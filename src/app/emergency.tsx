import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, Field, Reveal } from '@/components/ui';
import { Colors, glow, Gradients, Radius, Spacing } from '@/constants/theme';
import { formatDate, useT, type StringKey } from '@/i18n';
import { errorKey } from '@/api/client';
import { useAppStore, useCitizen } from '@/store/useAppStore';
import type { EmergencyRequest, EmergencyType } from '@/types';

const TYPES: { key: EmergencyType; label: StringKey; icon: 'car-outline' | 'business-outline' | 'medical-outline' }[] = [
  { key: 'ambulance', label: 'emg_ambulance', icon: 'car-outline' },
  { key: 'hospital', label: 'emg_hospital', icon: 'business-outline' },
  { key: 'medicine', label: 'emg_medicine', icon: 'medical-outline' },
];

export default function EmergencyScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useT();
  const citizen = useCitizen();
  const allEmergencies = useAppStore((s) => s.emergencies);
  const emergencies = useMemo(
    () => (citizen ? allEmergencies.filter((e) => e.citizenPhone === citizen.phone) : []),
    [allEmergencies, citizen],
  );
  const addEmergency = useAppStore((s) => s.addEmergency);

  const [type, setType] = useState<EmergencyType>('ambulance');
  const [patientName, setPatientName] = useState(citizen?.name ?? '');
  const [phone, setPhone] = useState(citizen?.phone ?? '');
  const [location, setLocation] = useState(citizen ? `${citizen.village}, ${t(`area_${citizen.area}`)}` : '');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<EmergencyRequest | null>(null);
  const [sending, setSending] = useState(false);

  const send = () => {
    const e: Record<string, string> = {};
    if (!patientName.trim()) e.patientName = t('requiredField');
    if (!/^\d{10}$/.test(phone)) e.phone = t('invalidPhone');
    if (!location.trim()) e.location = t('requiredField');
    setErrors(e);
    if (Object.keys(e).length) return;
    // TODO: in production the server should also push/SMS the on-duty health team.
    setSending(true);
    addEmergency({ type, patientName: patientName.trim(), phone, location: location.trim(), details: details.trim() })
      .then(setSent)
      .catch((err) => setErrors({ submit: t(errorKey(err)) }))
      .finally(() => setSending(false));
  };

  if (sent) {
    return (
      <View style={[styles.sent, { paddingBottom: insets.bottom + Spacing.xl }]}>
        <View style={styles.sentIcon}>
          <Ionicons name="checkmark-done" size={52} color="#fff" />
        </View>
        <AppText size={22} weight="bold" align="center">
          {t('emergencySent')}
        </AppText>
        <AppText color={Colors.textMuted} align="center">
          {t('emergencySentBody')}
        </AppText>
        <AppText size={20} weight="bold" color={Colors.red} style={{ marginTop: Spacing.md }}>
          {sent.id}
        </AppText>
        <View style={{ alignSelf: 'stretch', gap: Spacing.sm, marginTop: Spacing.xl }}>
          <Button title={t('call108')} variant="danger" icon="call" onPress={() => Linking.openURL('tel:108')} />
          <Button title={t('goHome')} variant="outline" onPress={() => router.back()} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]} keyboardShouldPersistTaps="handled">
        <Reveal style={styles.banner}>
          <Ionicons name="pulse" size={28} color={Colors.red} />
          <AppText size={13} color={Colors.redDark} style={{ flex: 1 }}>
            {t('emergencySubtitle')}
          </AppText>
        </Reveal>

        <Reveal index={1}>
        <Pressable onPress={() => Linking.openURL('tel:108')} style={({ pressed }) => [styles.callOuter, pressed && { transform: [{ scale: 0.98 }] }]}>
          <LinearGradient colors={Gradients.red} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.call}>
          <View style={styles.callIcon}>
            <Ionicons name="call" size={24} color={Colors.red} />
          </View>
          <AppText size={17} weight="bold" color="#fff" style={{ flex: 1 }}>
            {t('call108')}
          </AppText>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>
        </Reveal>

        <AppText size={13} weight="semibold" color={Colors.textMuted} style={{ marginTop: Spacing.xl, marginBottom: 6 }}>
          {t('emergencyType')}
        </AppText>
        <View style={styles.types}>
          {TYPES.map((ty) => {
            const active = ty.key === type;
            return (
              <Pressable key={ty.key} onPress={() => setType(ty.key)} style={[styles.type, active && styles.typeActive]}>
                <Ionicons name={ty.icon} size={26} color={active ? '#fff' : Colors.red} />
                <AppText size={12} weight="semibold" color={active ? '#fff' : Colors.text} align="center">
                  {t(ty.label)}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: Spacing.lg, marginTop: Spacing.lg }}>
          <Field label={t('patientName')} icon="person-outline" value={patientName} onChangeText={setPatientName} error={errors.patientName} />
          <Field
            label={t('phone')}
            icon="call-outline"
            value={phone}
            onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={10}
            error={errors.phone}
          />
          <Field
            label={t('location')}
            icon="location-outline"
            value={location}
            onChangeText={setLocation}
            placeholder={t('locationPh')}
            error={errors.location}
          />
          <Field label={t('emergencyDetails')} value={details} onChangeText={setDetails} multiline />
          {errors.submit ? (
            <AppText size={13} color={Colors.red}>
              {errors.submit}
            </AppText>
          ) : null}
          <Button title={t('sendEmergency')} variant="danger" icon="alert-circle" onPress={send} loading={sending} />
        </View>

        {emergencies.length > 0 && (
          <>
            <AppText weight="bold" style={{ marginTop: Spacing.xxl, marginBottom: Spacing.sm }}>
              {t('emergencyHistory')}
            </AppText>
            <View style={{ gap: Spacing.sm }}>
              {emergencies.map((e) => (
                <Card key={e.id} style={styles.historyRow}>
                  <Ionicons name={TYPES.find((x) => x.key === e.type)?.icon ?? 'medical-outline'} size={22} color={Colors.red} />
                  <View style={{ flex: 1 }}>
                    <AppText weight="semibold">{t(`emg_${e.type}`)}</AppText>
                    <AppText size={12} color={Colors.textMuted}>
                      {e.id} · {formatDate(e.createdAt, lang)} · {e.patientName}
                    </AppText>
                  </View>
                </Card>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg },
  banner: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
    backgroundColor: Colors.redSoft,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#F8CACA',
  },
  callOuter: { marginTop: Spacing.lg, borderRadius: Radius.xl, backgroundColor: Colors.red, ...glow(Colors.red) },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.xl,
  },
  callIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  types: { flexDirection: 'row', gap: Spacing.sm },
  type: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    paddingHorizontal: 4,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  typeActive: { backgroundColor: Colors.red, borderColor: Colors.red, ...glow(Colors.red) },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  sent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl, gap: Spacing.sm },
  sentIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
    borderWidth: 6,
    borderColor: Colors.redSoft,
    ...glow(Colors.red),
  },
});
