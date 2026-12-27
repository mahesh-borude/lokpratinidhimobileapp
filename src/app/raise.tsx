import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, Chip, Field, IconBubble, Reveal } from '@/components/ui';
import { Colors, glow, Gradients, Radius, Spacing } from '@/constants/theme';
import { AREAS, getService, isUrgentService, SERVICES } from '@/data/services';
import { useT } from '@/i18n';
import { errorKey } from '@/api/client';
import { openRequestFor } from '@/lib/requests';
import { useAppStore, useCitizen, useStaffMember } from '@/store/useAppStore';
import type { AreaId, ServiceId, ServiceRequest } from '@/types';

const MAX_PHOTOS = 4;

export default function RaiseScreen() {
  const insets = useSafeAreaInsets();
  const { t, tl } = useT();
  const params = useLocalSearchParams<{ service?: string }>();
  const citizen = useCitizen();
  const addRequest = useAppStore((s) => s.addRequest);
  const myRequests = useAppStore((s) => s.requests);

  // A service with an open request can't be picked again until that request is closed.
  const paramService = getService(params.service)?.id;
  const initialService = paramService && !openRequestFor(myRequests, paramService) ? paramService : undefined;
  const [step, setStep] = useState(initialService ? 1 : 0);
  const [service, setService] = useState<ServiceId | undefined>(initialService);
  const [subType, setSubType] = useState<string | undefined>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [area, setArea] = useState<AreaId>(citizen?.area ?? 'omerga');
  const [village, setVillage] = useState(citizen?.village ?? '');
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<ServiceRequest | null>(null);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const svc = getService(service);
  const sub = svc?.subTypes.find((s) => s.key === subType);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
    });
    if (!res.canceled) setPhotos((p) => [...p, ...res.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const goNext = () => {
    if (step === 0) {
      const e: Record<string, string> = {};
      if (!service) e.service = t('requiredField');
      if (!subType) e.subType = t('requiredField');
      setErrors(e);
      if (!Object.keys(e).length) setStep(1);
      return;
    }
    if (step === 1) {
      const e: Record<string, string> = {};
      if (!subType) e.subType = t('requiredField');
      if (!title.trim()) e.title = t('requiredField');
      if (!description.trim()) e.description = t('requiredField');
      if (!village.trim()) e.village = t('requiredField');
      setErrors(e);
      if (!Object.keys(e).length) setStep(2);
    }
  };

  const submit = async () => {
    if (!service || !subType) return;
    setSending(true);
    setSubmitError('');
    try {
      const req = await addRequest({
        title: title.trim(),
        description: description.trim(),
        service,
        subType,
        area,
        village: village.trim(),
        attachments: photos,
      });
      setSubmitted(req);
    } catch (e) {
      setSubmitError(t(errorKey(e)));
    } finally {
      setSending(false);
    }
  };

  if (submitted) {
    return (
      <View style={[styles.success, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <Reveal>
          <LinearGradient colors={Gradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.successIcon}>
            <Ionicons name="checkmark" size={56} color="#fff" />
          </LinearGradient>
        </Reveal>
        <AppText size={22} weight="bold" align="center">
          {t('submittedTitle')}
        </AppText>
        <AppText color={Colors.textMuted} align="center">
          {t('submittedBody')}
        </AppText>
        <View style={styles.idBox}>
          <AppText size={12} color={Colors.textMuted}>
            {t('requestNo')}
          </AppText>
          <AppText size={22} weight="bold" color={Colors.primaryDark}>
            {submitted.id}
          </AppText>
        </View>
        <RoutedTo request={submitted} />
        <View style={{ alignSelf: 'stretch', gap: Spacing.sm, marginTop: Spacing.lg }}>
          <Button title={t('viewRequest')} onPress={() => router.replace(`/request/${submitted.id}`)} />
          <Button title={t('goHome')} variant="outline" onPress={() => router.dismissTo('/home')} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stepper step={step} labels={[t('stepService'), t('stepDetails'), t('stepReview')]} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <View style={{ gap: Spacing.sm }}>
            {paramService && !initialService && (
              <AppText size={12} color={Colors.primaryDark} style={styles.openNote}>
                {t('openRequestNote')}
              </AppText>
            )}
            {SERVICES.map((s) => {
              const selected = s.id === service;
              const open = openRequestFor(myRequests, s.id);
              return (
                <Card
                  key={s.id}
                  onPress={() => {
                    if (open) return router.push(`/request/${open.id}`);
                    setService(s.id);
                    setSubType(undefined);
                  }}
                  style={[styles.serviceOption, selected && { borderColor: s.color, backgroundColor: s.soft }, open && { opacity: 0.75 }]}>
                  <IconBubble name={s.icon} color={open ? Colors.textMuted : s.color} bg={selected ? '#fff' : open ? Colors.graySoft : s.soft} />
                  <View style={{ flex: 1 }}>
                    <AppText weight="semibold">{tl(s.title)}</AppText>
                    <AppText size={12} color={Colors.textMuted} numberOfLines={1}>
                      {tl(s.description)}
                    </AppText>
                    {open ? (
                      <AppText size={11} weight="semibold" color={Colors.primaryDark}>
                        ⏳ {t('openRequestShort')} · {open.id} · {t('viewOpenRequest')} →
                      </AppText>
                    ) : (
                      isUrgentService(s.id) && (
                        <AppText size={11} weight="semibold" color={Colors.red}>
                          ⚡ {t('urgentToAdmin')}
                        </AppText>
                      )
                    )}
                  </View>
                  <Ionicons
                    name={open ? 'lock-closed-outline' : selected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={22}
                    color={open ? Colors.textMuted : selected ? s.color : Colors.border}
                  />
                </Card>
              );
            })}
            {svc && renderSubTypes()}
          </View>
        )}

        {step === 1 && svc && (
          <View style={{ gap: Spacing.lg }}>
            <Card style={[styles.serviceOption, { backgroundColor: svc.soft, borderColor: svc.soft }]}>
              <IconBubble name={svc.icon} color={svc.color} bg="#fff" />
              <AppText weight="semibold" style={{ flex: 1 }}>
                {tl(svc.title)}
              </AppText>
              <Pressable onPress={() => setStep(0)} hitSlop={8}>
                <AppText size={13} weight="semibold" color={svc.color}>
                  ✎
                </AppText>
              </Pressable>
            </Card>
            {renderSubTypes()}
            <Field
              label={t('requestTitle')}
              value={title}
              onChangeText={setTitle}
              placeholder={t('requestTitlePh')}
              error={errors.title}
              maxLength={80}
            />
            <Field
              label={t('description')}
              value={description}
              onChangeText={setDescription}
              placeholder={t('descriptionPh')}
              error={errors.description}
              multiline
              maxLength={1000}
            />
            <View style={{ gap: 6 }}>
              <AppText size={13} weight="semibold" color={Colors.textMuted}>
                {t('area')}
              </AppText>
              <View style={styles.chips}>
                {AREAS.map((a) => (
                  <Chip key={a} label={t(`area_${a}`)} icon="location-outline" selected={area === a} onPress={() => setArea(a)} />
                ))}
              </View>
            </View>
            <Field
              label={t('village')}
              icon="home-outline"
              value={village}
              onChangeText={setVillage}
              placeholder={t('villagePh')}
              error={errors.village}
            />
            <View style={{ gap: 6 }}>
              <AppText size={13} weight="semibold" color={Colors.textMuted}>
                {t('attachPhotos')} ({photos.length}/{MAX_PHOTOS})
              </AppText>
              <View style={styles.photos}>
                {photos.map((uri) => (
                  <View key={uri}>
                    <Image source={{ uri }} style={styles.photo} contentFit="cover" />
                    <Pressable style={styles.photoRemove} onPress={() => setPhotos((p) => p.filter((x) => x !== uri))} hitSlop={6}>
                      <Ionicons name="close" size={14} color="#fff" />
                    </Pressable>
                  </View>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <Pressable style={[styles.photo, styles.addPhoto]} onPress={pickPhoto}>
                    <Ionicons name="camera-outline" size={24} color={Colors.textMuted} />
                    <AppText size={11} color={Colors.textMuted}>
                      {t('addPhoto')}
                    </AppText>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        )}

        {step === 2 && svc && (
          <View style={{ gap: Spacing.md }}>
            <AppText color={Colors.textMuted}>{t('reviewHint')}</AppText>
            <Card style={{ gap: Spacing.md }}>
              <ReviewRow label={t('service')} value={tl(svc.title)} />
              <ReviewRow label={t('type')} value={sub ? tl(sub.label) : '-'} />
              <ReviewRow label={t('requestTitle')} value={title} />
              <ReviewRow label={t('description')} value={description} />
              <ReviewRow label={t('area')} value={`${village}, ${t(`area_${area}`)}`} />
              {citizen && <ReviewRow label={t('fullName')} value={`${citizen.name} · +91 ${citizen.phone}`} />}
              {isUrgentService(svc.id) && (
                <View style={styles.urgentNote}>
                  <Ionicons name="flash" size={16} color={Colors.red} />
                  <AppText size={12} color={Colors.redDark} style={{ flex: 1 }}>
                    {t('urgentToAdminBody')}
                  </AppText>
                </View>
              )}
              {photos.length > 0 && (
                <View style={styles.photos}>
                  {photos.map((uri) => (
                    <Image key={uri} source={{ uri }} style={styles.photoSmall} contentFit="cover" />
                  ))}
                </View>
              )}
            </Card>
          </View>
        )}
      </ScrollView>

      {submitError ? (
        <AppText size={13} color={Colors.red} align="center" style={{ padding: Spacing.sm, backgroundColor: Colors.redSoft }}>
          {submitError}
        </AppText>
      ) : null}
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.md }]}>
        {step > 0 && <Button title={t('back')} variant="outline" onPress={() => setStep(step - 1)} style={{ flex: 1 }} />}
        {step < 2 ? (
          <Button title={t('next')} onPress={goNext} style={{ flex: 2 }} />
        ) : (
          <Button title={t('submit')} icon="paper-plane-outline" onPress={submit} loading={sending} style={{ flex: 2 }} />
        )}
      </View>
    </KeyboardAvoidingView>
  );

  function renderSubTypes() {
    if (!svc) return null;
    return (
      <View style={{ gap: 6, marginTop: step === 0 ? Spacing.md : 0 }}>
        <AppText size={13} weight="semibold" color={Colors.textMuted}>
          {t('selectSubType')}
        </AppText>
        <View style={styles.chips}>
          {svc.subTypes.map((st) => (
            <Chip
              key={st.key}
              label={tl(st.label)}
              selected={subType === st.key}
              color={svc.color}
              onPress={() => setSubType(st.key)}
            />
          ))}
        </View>
        {errors.subType && !subType ? (
          <AppText size={12} color={Colors.red}>
            {errors.subType}
          </AppText>
        ) : null}
      </View>
    );
  }
}

function Stepper({ step, labels }: { step: number; labels: string[] }) {
  return (
    <View style={styles.stepper}>
      {labels.map((label, i) => {
        const done = i < step;
        const active = i === step;
        return (
          <View key={label} style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                (done || active) && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                active && glow(Colors.primary),
              ]}>
              {done ? (
                <Ionicons name="checkmark" size={14} color="#fff" />
              ) : (
                <AppText size={12} weight="bold" color={active ? '#fff' : Colors.textMuted}>
                  {i + 1}
                </AppText>
              )}
            </View>
            <AppText size={12} weight={active ? 'semibold' : 'regular'} color={active ? Colors.text : Colors.textMuted}>
              {label}
            </AppText>
            {i < labels.length - 1 && <View style={[styles.stepLine, done && { backgroundColor: Colors.primary }]} />}
          </View>
        );
      })}
    </View>
  );
}

function RoutedTo({ request }: { request: ServiceRequest }) {
  const { t, tl } = useT();
  const staff = useStaffMember(request.assignedTo);
  if (!staff) return null;
  const svc = getService(request.service);
  const urgent = request.priority === 'urgent';
  return (
    <View style={[styles.routed, urgent && { backgroundColor: Colors.redSoft, borderColor: '#F8C9C9' }]}>
      <IconBubble
        name={urgent ? 'flash' : 'person'}
        color={urgent ? Colors.red : Colors.navy}
        bg="#fff"
        size={40}
      />
      <View style={{ flex: 1 }}>
        <AppText size={12} color={Colors.textMuted}>
          {t('routedTo')}
        </AppText>
        <AppText weight="bold">{tl(staff.name)}</AppText>
        <AppText size={12} color={urgent ? Colors.red : Colors.textMuted}>
          {urgent
            ? `${t('roleAdmin')} · ${t('urgentToAdmin')}`
            : `${t('roleOperator')} · ${t(`area_${request.area}`)} · ${svc ? tl(svc.title) : ''}`}
        </AppText>
      </View>
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <AppText size={12} color={Colors.textMuted}>
        {label}
      </AppText>
      <AppText weight="medium">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  stepItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: { flex: 1, height: 2, backgroundColor: Colors.border, marginHorizontal: 4 },
  content: { padding: Spacing.lg, paddingBottom: 40 },
  serviceOption: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderWidth: 1.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photo: { width: 76, height: 76, borderRadius: Radius.md },
  photoSmall: { width: 56, height: 56, borderRadius: Radius.sm },
  addPhoto: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openNote: { backgroundColor: Colors.primarySoft, padding: Spacing.sm, borderRadius: Radius.sm },
  urgentNote: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'flex-start',
    backgroundColor: Colors.redSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
  },
  routed: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.lg,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.navySoft,
    borderWidth: 1,
    borderColor: '#D5DFEC',
  },
  photoRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    shadowColor: '#7C4A1E',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl, gap: Spacing.sm },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 6,
    borderColor: Colors.greenSoft,
    ...glow(Colors.green),
  },
  idBox: {
    marginTop: Spacing.lg,
    alignItems: 'center',
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xxl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
  },
});
