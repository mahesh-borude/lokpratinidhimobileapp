import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { errorKey } from '@/api/client';
import { AppText, Button, Card, EmptyState, Field, IconBubble } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { getService } from '@/data/services';
import { useT } from '@/i18n';
import { useAppStore, useStaffMember, useStaffUser } from '@/store/useAppStore';

/** Admin: change an officer's name and mobile number. Their area and service stay fixed (routing uses them). */
export default function EditOfficerScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tl } = useT();
  const me = useStaffUser();
  const officer = useStaffMember(id);
  const updateStaff = useAppStore((s) => s.updateStaff);

  // Hindi / English start empty when they only repeat the Marathi name (the server falls back to it).
  const [nameMr, setNameMr] = useState(officer?.name.mr ?? '');
  const [nameHi, setNameHi] = useState(officer && officer.name.hi !== officer.name.mr ? officer.name.hi : '');
  const [nameEn, setNameEn] = useState(officer && officer.name.en !== officer.name.mr ? officer.name.en : '');
  const [phone, setPhone] = useState(officer?.phone ?? '');
  const [error, setError] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!officer || me?.role !== 'admin') return <EmptyState icon="alert-circle-outline" title={t('officerNotFound')} />;

  const svc = getService(officer.service);
  const isAdmin = officer.role === 'admin';

  const save = async () => {
    const errs: Record<string, string> = {};
    if (!nameMr.trim()) errs.nameMr = t('required');
    if (!/^[6-9]\d{9}$/.test(phone)) errs.phone = t('invalidPhone');
    setError(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await updateStaff(officer.id, { name: { mr: nameMr.trim(), hi: nameHi.trim(), en: nameEn.trim() }, phone });
      router.back();
    } catch (e) {
      setError({ form: t(errorKey(e)) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        <Card style={styles.slot}>
          <IconBubble
            name={isAdmin ? 'shield-checkmark' : (svc?.icon ?? 'person')}
            color={isAdmin ? Colors.navy : svc!.color}
            bg={isAdmin ? Colors.navySoft : svc!.soft}
            size={44}
          />
          <View style={{ flex: 1 }}>
            <AppText weight="bold">{isAdmin ? t('roleAdmin') : `${t(`area_${officer.area!}`)} · ${tl(svc!.title)}`}</AppText>
            <AppText size={12} color={Colors.textMuted}>
              {t('officerSlotNote')}
            </AppText>
          </View>
        </Card>

        <Field label={`${t('fullName')} (मराठी)`} icon="person-outline" value={nameMr} onChangeText={setNameMr} error={error.nameMr} />
        <Field label={`${t('fullName')} (हिंदी) · ${t('optional')}`} icon="person-outline" value={nameHi} onChangeText={setNameHi} />
        <Field
          label={`${t('fullName')} (English) · ${t('optional')}`}
          icon="person-outline"
          value={nameEn}
          onChangeText={setNameEn}
          autoCapitalize="words"
        />
        <Field
          label={t('enterPhone')}
          icon="call-outline"
          keyboardType="number-pad"
          maxLength={10}
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
          error={error.phone}
        />
        <AppText size={12} color={Colors.textMuted}>
          {t('officerPhoneNote')}
        </AppText>

        {error.form ? (
          <AppText size={13} color={Colors.red}>
            {error.form}
          </AppText>
        ) : null}
        <Button title={t('save')} variant="secondary" icon="checkmark" onPress={save} loading={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { padding: Spacing.lg, gap: Spacing.lg },
  slot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
