import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguageToggle } from '@/components/domain';
import { AppText, Button, Chip, Field, GradientHeader, Reveal } from '@/components/ui';
import { Colors, Gradients, Radius, Shadow, Spacing } from '@/constants/theme';
import { AREAS } from '@/data/services';
import { errorKey, fileUrl } from '@/api/client';
import { toLocalDigits, useT } from '@/i18n';
import {
  ageFromDob,
  docTypeForAge,
  formatAadhaarInput,
  formatDob,
  isValidAadhaar,
  isValidEmail,
  isValidVoterId,
  MASKED_AADHAAR,
  maskDobInput,
  maskDoc,
  parseDob,
} from '@/lib/citizen';
import { useAppStore, useCitizen } from '@/store/useAppStore';
import type { AreaId } from '@/types';

type Step = 'phone' | 'otp' | 'details' | 'identity';
const STEPS: Step[] = ['phone', 'otp', 'details', 'identity'];

/**
 * Citizen login + registration.
 *   phone → OTP → (registered? → home) : details → identity (voter id if 18+, Aadhaar if under 18)
 * With ?edit=1 it edits the logged-in citizen's profile (details → identity).
 */
export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useT();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const existing = useCitizen();
  const requestOtp = useAppStore((s) => s.requestOtp);
  const verifyOtpApi = useAppStore((s) => s.verifyOtp);
  const saveProfile = useAppStore((s) => s.saveProfile);
  const isEdit = edit === '1' && !!existing;

  const [step, setStep] = useState<Step>(isEdit ? 'details' : 'phone');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState(existing?.name ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [dobInput, setDobInput] = useState(existing ? formatDob(existing.dob) : '');
  const [area, setArea] = useState<AreaId>(existing?.area ?? 'omerga');
  const [village, setVillage] = useState(existing?.village ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  // The server keeps only the last 4 Aadhaar digits; on edit an empty field means "keep it".
  const keptAadhaar = existing?.docType === 'aadhaar' && MASKED_AADHAAR.test(existing.docNumber) ? existing.docNumber : undefined;
  const [docNumber, setDocNumber] = useState(keptAadhaar ? '' : (existing?.docNumber ?? ''));
  const [guardianName, setGuardianName] = useState(existing?.guardianName ?? '');
  const [docPhoto, setDocPhoto] = useState<string | undefined>(existing?.docPhoto);
  const [error, setError] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [devCode, setDevCode] = useState<string>();
  const [regToken, setRegToken] = useState<string>();

  const dob = parseDob(dobInput);
  const age = dob ? ageFromDob(dob) : null;
  const docType = age !== null ? docTypeForAge(age) : 'voter';

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const goHome = () => router.replace('/home');

  /** Runs an API call with a spinner; shows the error under `field`. */
  const run = async (field: string, fn: () => Promise<void>) => {
    setError({});
    setLoading(true);
    try {
      await fn();
    } catch (e) {
      setError({ [field]: t(errorKey(e)) });
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = () => {
    if (!/^[6-9]\d{9}$/.test(phone)) return setError({ phone: t('invalidPhone') });
    run(step === 'otp' ? 'otp' : 'phone', async () => {
      const res = await requestOtp(phone, 'citizen');
      setDevCode(res.devCode);
      setOtp('');
      setStep('otp');
    });
  };

  const verifyOtp = () => {
    if (!/^\d{4}$/.test(otp)) return setError({ otp: t('invalidOtp') });
    run('otp', async () => {
      const res = await verifyOtpApi(phone, otp, 'citizen');
      if (res.status === 'loggedIn') return goHome();
      setRegToken(res.registrationToken);
      setStep('details');
    });
  };

  const submitDetails = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = t('requiredField');
    if (!isValidEmail(email.trim())) e.email = t('invalidEmail');
    if (!dob || (age !== null && age > 120)) e.dob = t('invalidDob');
    if (!village.trim()) e.village = t('requiredField');
    setError(e);
    if (Object.keys(e).length) return;
    // Age decides the document; clear a number typed for the other document type.
    if (existing && existing.docType !== docType) setDocNumber('');
    setStep('identity');
  };

  const finish = () => {
    const e: Record<string, string> = {};
    const keepAadhaar = docType === 'aadhaar' && !docNumber && !!keptAadhaar;
    if (docType === 'voter' && !isValidVoterId(docNumber)) e.doc = t('invalidVoterId');
    if (docType === 'aadhaar' && !keepAadhaar && !isValidAadhaar(docNumber)) e.doc = t('invalidAadhaar');
    if (docType === 'aadhaar' && !guardianName.trim()) e.guardian = t('requiredField');
    setError(e);
    if (Object.keys(e).length || !dob) return;
    run('submit', async () => {
      await saveProfile(
        {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          dob,
          docNumber: keepAadhaar ? keptAadhaar! : docNumber,
          docPhoto,
          guardianName: docType === 'aadhaar' ? guardianName.trim() : undefined,
          area,
          village: village.trim(),
          address: address.trim(),
        },
        isEdit ? undefined : regToken,
      );
      if (isEdit) close();
      else goHome();
    });
  };

  const pickDocPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!res.canceled) setDocPhoto(res.assets[0].uri);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <GradientHeader colors={Gradients.saffron} style={[styles.hero, { paddingTop: insets.top + Spacing.md }]}>
          <View style={styles.topRow}>
            <Pressable onPress={close} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
            <LanguageToggle dark />
          </View>
          <Reveal>
            <View style={styles.logo}>
              <Ionicons name="person-circle" size={38} color={Colors.primary} />
            </View>
          </Reveal>
          <AppText size={22} weight="bold" color="#fff" align="center">
            {isEdit ? t('editProfile') : t('citizenLoginTitle')}
          </AppText>
          <AppText size={13} color="rgba(255,255,255,0.9)" align="center">
            {t('appName')}
          </AppText>
        </GradientHeader>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
          <Steps step={step} from={isEdit ? 2 : 0} />

          {step === 'phone' && (
            <View style={styles.form}>
              <AppText size={20} weight="bold">
                {t('welcome')}
              </AppText>
              <AppText color={Colors.textMuted}>{t('onboardingIntro')}</AppText>
              <Field
                label={t('enterPhone')}
                icon="call-outline"
                keyboardType="number-pad"
                maxLength={10}
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
                placeholder="98XXXXXXXX"
                error={error.phone}
              />
              <Button title={t('sendOtp')} onPress={sendOtp} loading={loading} />
              <Hint text={t('demoCitizenHint')} onPress={() => setPhone('9876543210')} />
            </View>
          )}

          {step === 'otp' && (
            <View style={styles.form}>
              <AppText size={20} weight="bold">
                {t('enterOtp')}
              </AppText>
              <AppText color={Colors.textMuted}>+91 {phone}</AppText>
              <Field
                label="OTP"
                icon="keypad-outline"
                keyboardType="number-pad"
                maxLength={4}
                value={otp}
                onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
                placeholder="• • • •"
                error={error.otp}
                autoFocus
              />
              <AppText size={12} color={Colors.textMuted}>
                {t('otpHint')}
              </AppText>
              {devCode && <Hint text={`${t('demoOtp')}: ${devCode}`} onPress={() => setOtp(devCode)} />}
              <Button title={t('verify')} onPress={verifyOtp} loading={loading} />
              <View style={styles.otpLinks}>
                <Button small title={t('back')} variant="ghost" onPress={() => setStep('phone')} />
                <Button small title={t('resendOtp')} variant="ghost" onPress={sendOtp} disabled={loading} />
              </View>
            </View>
          )}

          {step === 'details' && (
            <View style={styles.form}>
              <View>
                <AppText size={20} weight="bold">
                  {isEdit ? t('yourDetails') : t('newRegistration')}
                </AppText>
                {!isEdit && <AppText color={Colors.textMuted}>{t('newRegistrationBody')}</AppText>}
              </View>
              <Field
                label={t('fullName')}
                icon="person-outline"
                value={name}
                onChangeText={setName}
                placeholder={t('fullNamePh')}
                error={error.name}
              />
              <Field
                label={t('email')}
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                placeholder={t('emailPh')}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={error.email}
              />
              <View>
                <Field
                  label={t('dob')}
                  icon="calendar-outline"
                  value={dobInput}
                  onChangeText={(v) => setDobInput(maskDobInput(v))}
                  placeholder={t('dobPh')}
                  keyboardType="number-pad"
                  maxLength={10}
                  error={error.dob}
                />
                {age !== null && age <= 120 && (
                  <View style={[styles.ageBadge, { backgroundColor: age >= 18 ? Colors.greenSoft : Colors.blueSoft }]}>
                    <Ionicons name="id-card-outline" size={14} color={age >= 18 ? Colors.green : Colors.blue} />
                    <AppText size={12} weight="semibold" color={age >= 18 ? Colors.green : Colors.blue}>
                      {t('age')}: {toLocalDigits(String(age), lang)} {t('years')} · {age >= 18 ? t('voterIdShort') : t('aadhaarShort')}
                    </AppText>
                  </View>
                )}
              </View>
              <View style={{ gap: 6 }}>
                <AppText size={13} weight="semibold" color={Colors.textMuted}>
                  {t('area')}
                </AppText>
                <View style={styles.chips}>
                  {AREAS.map((a) => (
                    <Chip key={a} label={t(`area_${a}`)} selected={area === a} onPress={() => setArea(a)} icon="location-outline" />
                  ))}
                </View>
              </View>
              <Field
                label={t('village')}
                icon="home-outline"
                value={village}
                onChangeText={setVillage}
                placeholder={t('villagePh')}
                error={error.village}
              />
              <Field label={t('address')} value={address} onChangeText={setAddress} placeholder={t('addressPh')} multiline />
              <Button title={t('next')} icon="arrow-forward" onPress={submitDetails} />
            </View>
          )}

          {step === 'identity' && (
            <View style={styles.form}>
              <AppText size={20} weight="bold">
                {t('identityProof')}
              </AppText>
              <View style={[styles.docBanner, docType === 'aadhaar' && { backgroundColor: Colors.blueSoft }]}>
                <Ionicons
                  name={docType === 'voter' ? 'finger-print-outline' : 'card-outline'}
                  size={26}
                  color={docType === 'voter' ? Colors.green : Colors.blue}
                />
                <View style={{ flex: 1 }}>
                  <AppText weight="bold" color={docType === 'voter' ? Colors.green : Colors.blue}>
                    {docType === 'voter' ? t('voterIdShort') : t('aadhaarShort')}
                  </AppText>
                  <AppText size={12} color={Colors.text}>
                    {docType === 'voter' ? t('voterIdRequired') : t('aadhaarRequired')}
                  </AppText>
                </View>
              </View>

              {docType === 'voter' ? (
                <Field
                  label={t('voterId')}
                  icon="finger-print-outline"
                  value={docNumber}
                  onChangeText={(v) => setDocNumber(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                  placeholder={t('voterIdPh')}
                  autoCapitalize="characters"
                  maxLength={10}
                  error={error.doc}
                />
              ) : (
                <>
                  <Field
                    label={t('aadhaar')}
                    icon="card-outline"
                    value={formatAadhaarInput(docNumber)}
                    onChangeText={(v) => setDocNumber(v.replace(/\D/g, '').slice(0, 12))}
                    placeholder={keptAadhaar ? maskDoc('aadhaar', keptAadhaar) : t('aadhaarPh')}
                    keyboardType="number-pad"
                    maxLength={14}
                    error={error.doc}
                  />
                  {keptAadhaar ? (
                    <AppText size={12} color={Colors.textMuted} style={{ marginTop: -Spacing.sm }}>
                      {t('aadhaarKeepHint')}
                    </AppText>
                  ) : null}
                  <Field
                    label={t('guardianName')}
                    icon="people-outline"
                    value={guardianName}
                    onChangeText={setGuardianName}
                    placeholder={t('guardianNamePh')}
                    error={error.guardian}
                  />
                </>
              )}

              <View style={{ gap: 6 }}>
                <AppText size={13} weight="semibold" color={Colors.textMuted}>
                  {t('uploadDoc')}
                </AppText>
                <Pressable onPress={pickDocPhoto} style={styles.docUpload}>
                  {docPhoto ? (
                    <>
                      <Image source={{ uri: fileUrl(docPhoto) }} style={styles.docImage} contentFit="cover" />
                      <AppText size={13} weight="semibold" color={Colors.primaryDark}>
                        {t('changePhoto')}
                      </AppText>
                    </>
                  ) : (
                    <>
                      <Ionicons name="cloud-upload-outline" size={28} color={Colors.textMuted} />
                      <AppText size={13} color={Colors.textMuted}>
                        {t('addPhoto')}
                      </AppText>
                    </>
                  )}
                </Pressable>
              </View>

              <View style={styles.secure}>
                <Ionicons name="lock-closed-outline" size={14} color={Colors.textMuted} />
                <AppText size={12} color={Colors.textMuted} style={{ flex: 1 }}>
                  {t('docSecure')}
                </AppText>
              </View>
              {error.submit ? (
                <AppText size={13} color={Colors.red}>
                  {error.submit}
                </AppText>
              ) : null}
              <Button title={isEdit ? t('save') : t('finish')} icon="checkmark-circle-outline" onPress={finish} loading={loading} />
              <Button title={t('back')} variant="ghost" onPress={() => setStep('details')} />
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Steps({ step, from }: { step: Step; from: number }) {
  const shown = STEPS.slice(from);
  const idx = shown.indexOf(step);
  return (
    <View style={styles.steps}>
      {shown.map((s, i) => (
        <View key={s} style={[styles.stepBar, { backgroundColor: i <= idx ? Colors.primary : Colors.border }]} />
      ))}
    </View>
  );
}

function Hint({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.hint}>
      <Ionicons name="information-circle-outline" size={16} color={Colors.navy} />
      <AppText size={12} color={Colors.navy} style={{ flex: 1 }}>
        {text}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: 48,
    gap: 4,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'stretch', marginBottom: Spacing.md },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    ...Shadow.raised,
  },
  sheet: {
    flex: 1,
    marginTop: -24,
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.xl + 8,
    borderTopRightRadius: Radius.xl + 8,
    padding: Spacing.xl,
  },
  steps: { flexDirection: 'row', gap: 6, marginBottom: Spacing.xl },
  stepBar: { flex: 1, height: 4, borderRadius: 2 },
  form: { gap: Spacing.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  ageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  docBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.greenSoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  docUpload: {
    minHeight: 110,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: Spacing.md,
  },
  docImage: { width: 160, height: 100, borderRadius: Radius.sm },
  secure: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  otpLinks: { flexDirection: 'row', justifyContent: 'space-between' },
  hint: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
    backgroundColor: Colors.navySoft,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
});
