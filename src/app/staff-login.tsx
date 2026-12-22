import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguageToggle } from '@/components/domain';
import { AppText, Button, Field, IconBubble, GradientHeader, Reveal } from '@/components/ui';
import { Colors, Gradients, Radius, Shadow, Spacing } from '@/constants/theme';
import { getService } from '@/data/services';
import { errorKey } from '@/api/client';
import { useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { Staff } from '@/types';

/** Admin / operator login: mobile → OTP. In demo mode the accounts are listed for quick selection. */
export default function StaffLoginScreen() {
  const insets = useSafeAreaInsets();
  const { t, tl } = useT();
  const requestOtp = useAppStore((s) => s.requestOtp);
  const verifyOtp = useAppStore((s) => s.verifyOtp);
  const [devCode, setDevCode] = useState<string>();
  const directory = useAppStore((s) => s.staff);
  const demoMode = useAppStore((s) => s.demoMode);
  const loadDirectory = useAppStore((s) => s.loadDirectory);
  useEffect(() => {
    loadDirectory().catch(() => {});
  }, [loadDirectory]);

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const staff = directory.find((s) => s.phone === phone);
  const admins = directory.filter((s) => s.role === 'admin');
  const operators = directory.filter((s) => s.role === 'operator');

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
    if (!/^\d{10}$/.test(phone)) return setError({ phone: t('invalidPhone') });
    run(step === 'otp' ? 'otp' : 'phone', async () => {
      const res = await requestOtp(phone, 'staff');
      setDevCode(res.devCode);
      setOtp('');
      setStep('otp');
    });
  };

  const verify = () => {
    if (!/^\d{4}$/.test(otp)) return setError({ otp: t('invalidOtp') });
    run('otp', async () => {
      await verifyOtp(phone, otp, 'staff');
      router.replace('/staff');
    });
  };

  const pick = (s: Staff) => {
    setPhone(s.phone);
    setError({});
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <GradientHeader colors={Gradients.navy} style={[styles.hero, { paddingTop: insets.top + Spacing.md }]}>
          <View style={styles.topRow}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              hitSlop={10}
              style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
            <LanguageToggle dark />
          </View>
          <Reveal>
            <View style={styles.logo}>
              <Ionicons name="briefcase" size={32} color={Colors.navy} />
            </View>
          </Reveal>
          <AppText size={22} weight="bold" color="#fff" align="center">
            {t('staffLoginTitle')}
          </AppText>
          <AppText size={13} color="rgba(255,255,255,0.85)" align="center">
            {t('staffLoginIntro')}
          </AppText>
        </GradientHeader>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
          {step === 'phone' ? (
            <View style={styles.form}>
              <Field
                label={t('enterPhone')}
                icon="call-outline"
                keyboardType="number-pad"
                maxLength={10}
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
                placeholder="90XXXXXXXX"
                error={error.phone}
              />
              <Button title={t('sendOtp')} variant="secondary" onPress={sendOtp} loading={loading} />

              {demoMode && directory.length > 0 && (
                <>
                  <AppText size={13} weight="semibold" color={Colors.textMuted} style={{ marginTop: Spacing.sm }}>
                    {t('demoAccounts')}
                  </AppText>
                  <View style={styles.accounts}>
                    {[...admins, ...operators].map((o) => (
                      <AccountRow key={o.id} staff={o} selected={phone === o.phone} onPress={() => pick(o)} />
                    ))}
                  </View>
                </>
              )}
            </View>
          ) : (
            <View style={styles.form}>
              {staff && (
                <View style={styles.selected}>
                  <AppText weight="bold">{tl(staff.name)}</AppText>
                  <AppText size={12} color={Colors.textMuted}>
                    {staff.role === 'admin'
                      ? t('roleAdmin')
                      : `${t('roleOperator')} · ${t(`area_${staff.area!}`)} · ${tl(getService(staff.service)!.title)}`}
                  </AppText>
                </View>
              )}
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
              {devCode && (
                <Pressable onPress={() => setOtp(devCode)} style={styles.selected}>
                  <AppText size={13} weight="semibold" color={Colors.navy}>
                    {t('demoOtp')}: {devCode}
                  </AppText>
                </Pressable>
              )}
              <Button title={t('verify')} variant="secondary" onPress={verify} loading={loading} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Button small title={t('back')} variant="ghost" onPress={() => setStep('phone')} />
                <Button small title={t('resendOtp')} variant="ghost" onPress={sendOtp} disabled={loading} />
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AccountRow({ staff, selected, onPress }: { staff: Staff; selected: boolean; onPress: () => void }) {
  const { t, tl } = useT();
  const svc = getService(staff.service);
  const isAdmin = staff.role === 'admin';
  return (
    <Pressable onPress={onPress} style={[styles.account, selected && styles.accountSelected]}>
      <IconBubble
        name={isAdmin ? 'shield-checkmark' : (svc?.icon ?? 'person')}
        color={isAdmin ? Colors.navy : svc!.color}
        bg={isAdmin ? Colors.navySoft : svc!.soft}
        size={36}
      />
      <View style={{ flex: 1 }}>
        <AppText size={14} weight="semibold">
          {isAdmin ? t('roleAdmin') : `${t(`area_${staff.area!}`)} · ${tl(svc!.title)}`}
        </AppText>
        <AppText size={12} color={Colors.textMuted}>
          {tl(staff.name)} · {staff.phone}
        </AppText>
      </View>
      {selected && <Ionicons name="checkmark-circle" size={20} color={Colors.navy} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingHorizontal: Spacing.lg, paddingBottom: 48, gap: 4 },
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
  form: { gap: Spacing.lg },
  accounts: { gap: Spacing.sm },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  accountSelected: { borderColor: Colors.navy, backgroundColor: Colors.navySoft },
  selected: { backgroundColor: Colors.navySoft, padding: Spacing.md, borderRadius: Radius.md },
});
