import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, type ComponentProps } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, GradientHeader, Reveal } from '@/components/ui';
import { Colors, Gradients, Radius, Shadow, Spacing } from '@/constants/theme';
import { isOpen } from '@/data/services';
import { toLocalDigits, useT } from '@/i18n';
import { LANG_LABELS } from '@/i18n/strings';
import { ageFromDob, formatDob, maskDoc } from '@/lib/citizen';
import { useAppStore, useCitizen } from '@/store/useAppStore';
import type { Lang } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

function confirm(title: string, okLabel: string, cancelLabel: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(title)) onOk();
    return;
  }
  Alert.alert(title, undefined, [
    { text: cancelLabel, style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk },
  ]);
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useT();
  const citizen = useCitizen();
  const allRequests = useAppStore((s) => s.requests);
  const setLang = useAppStore((s) => s.setLang);
  const logout = useAppStore((s) => s.logout);
  const requests = useMemo(() => allRequests.filter((r) => r.citizenPhone === citizen?.phone), [allRequests, citizen?.phone]);
  const leave = (fn: () => void) => () => {
    fn();
    router.replace('/');
  };

  const total = requests.length;
  const pending = requests.filter((r) => isOpen(r.status)).length;
  const resolved = total - pending;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <GradientHeader style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <Reveal>
          <LinearGradient colors={Gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatarRing}>
            <View style={styles.avatar}>
              <AppText size={30} weight="bold" color={Colors.primary}>
                {citizen?.name?.trim()[0] ?? '?'}
              </AppText>
            </View>
          </LinearGradient>
        </Reveal>
        <AppText size={20} weight="bold" color="#fff">
          {citizen?.name ?? t('guestCitizen')}
        </AppText>
        {citizen && (
          <AppText size={13} color="rgba(255,255,255,0.9)">
            +91 {citizen.phone} · {citizen.village}, {t(`area_${citizen.area}`)}
          </AppText>
        )}
        <Button
          small
          variant="outline"
          title={t('editProfile')}
          icon="create-outline"
          onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })}
          style={styles.headerBtn}
        />
      </GradientHeader>

      <View style={styles.body}>
        <Reveal index={1}>
        <Card style={styles.stats}>
          <Stat value={total} label={t('totalRequests')} color={Colors.navy} />
          <View style={styles.divider} />
          <Stat value={pending} label={t('pendingRequests')} color={Colors.primaryDark} />
          <View style={styles.divider} />
          <Stat value={resolved} label={t('resolvedRequests')} color={Colors.green} />
        </Card>
        </Reveal>

        {citizen && (
          <>
            <AppText weight="bold" style={styles.groupTitle}>
              {t('myDetails')}
            </AppText>
            <Card style={{ gap: Spacing.md }}>
              <Detail icon="mail-outline" label={t('email')} value={citizen.email} />
              <Detail
                icon="calendar-outline"
                label={t('dob')}
                value={`${formatDob(citizen.dob)} · ${t('age')} ${toLocalDigits(String(ageFromDob(citizen.dob)), lang)} ${t('years')}`}
              />
              <Detail
                icon={citizen.docType === 'voter' ? 'finger-print-outline' : 'card-outline'}
                label={citizen.docType === 'voter' ? t('voterIdShort') : t('aadhaarShort')}
                value={maskDoc(citizen.docType, citizen.docNumber)}
                status={citizen.verified ? t('idVerified') : t('idNotVerified')}
                verified={!!citizen.verified}
              />
              {citizen.guardianName ? <Detail icon="people-outline" label={t('guardianName')} value={citizen.guardianName} /> : null}
              {citizen.address ? <Detail icon="home-outline" label={t('address')} value={citizen.address} /> : null}
            </Card>
          </>
        )}

        <AppText weight="bold" style={styles.groupTitle}>
          {t('language')}
        </AppText>
        <Card style={{ padding: 0 }}>
          {(Object.keys(LANG_LABELS) as Lang[]).map((l, i) => (
            <Pressable key={l} onPress={() => setLang(l)} style={[styles.row, i > 0 && styles.rowBorder]}>
              <AppText style={{ flex: 1 }} weight={l === lang ? 'semibold' : 'regular'}>
                {LANG_LABELS[l]}
              </AppText>
              <Ionicons
                name={l === lang ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={l === lang ? Colors.primary : Colors.textMuted}
              />
            </Pressable>
          ))}
        </Card>

        <AppText weight="bold" style={styles.groupTitle}>
          {t('about')}
        </AppText>
        <Card style={{ gap: Spacing.sm }}>
          <AppText weight="semibold">{t('mlaName')}</AppText>
          <AppText size={12} color={Colors.primaryDark}>
            {t('mlaRole')} · {t('constituency')}
          </AppText>
          <AppText size={13} color={Colors.textMuted}>
            {t('aboutBody')}
          </AppText>
        </Card>

        <Card style={{ padding: 0, marginTop: Spacing.lg }}>
          <Row icon="pulse-outline" label={t('emergencyHistory')} onPress={() => router.push('/emergency')} />
          <Row icon="shield-checkmark-outline" label={t('privacy')} border />
          <Row icon="document-outline" label={t('terms')} border />
          {citizen && (
            <Row
              icon="log-out-outline"
              label={t('logout')}
              danger
              border
              onPress={() => confirm(t('logoutConfirm'), t('logout'), t('cancel'), leave(logout))}
            />
          )}
        </Card>

        <AppText size={11} color={Colors.textMuted} align="center" style={{ marginTop: Spacing.xl }}>
          {t('appName')} · {t('version')} {Constants.expoConfig?.version ?? '1.0.0'}
          {'\n'}
          {t('demoNote')}
        </AppText>
      </View>
    </ScrollView>
  );
}

function Detail({
  icon,
  label,
  value,
  verified,
  status,
}: {
  icon: IconName;
  label: string;
  value: string;
  verified?: boolean;
  /** Text for the verification pill; omit for plain rows. */
  status?: string;
}) {
  return (
    <View style={styles.detail}>
      <Ionicons name={icon} size={18} color={Colors.navy} />
      <View style={{ flex: 1 }}>
        <AppText size={12} color={Colors.textMuted}>
          {label}
        </AppText>
        <AppText weight="medium">{value}</AppText>
      </View>
      {status ? (
        <View style={[styles.idPill, { backgroundColor: verified ? Colors.greenSoft : Colors.graySoft }]}>
          <Ionicons name={verified ? 'checkmark-circle' : 'time-outline'} size={14} color={verified ? Colors.green : Colors.textMuted} />
          <AppText size={11} weight="semibold" color={verified ? Colors.green : Colors.textMuted}>
            {status}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <AppText size={22} weight="bold" color={color}>
        {value}
      </AppText>
      <AppText size={12} color={Colors.textMuted}>
        {label}
      </AppText>
    </View>
  );
}

function Row({
  icon,
  label,
  onPress,
  border,
  danger,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
  border?: boolean;
  danger?: boolean;
}) {
  const color = danger ? Colors.red : Colors.text;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, border && styles.rowBorder, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={danger ? Colors.red : Colors.navy} />
      <AppText style={{ flex: 1 }} color={color}>
        {label}
      </AppText>
      <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingBottom: 56,
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    gap: 2,
  },
  avatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    ...Shadow.raised,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtn: { marginTop: Spacing.md, backgroundColor: '#fff', borderColor: '#fff' },
  body: { paddingHorizontal: Spacing.lg, marginTop: -36 },
  stats: { flexDirection: 'row', alignItems: 'center', ...Shadow.raised },
  detail: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  idPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.pill },
  divider: { width: 1, height: 36, backgroundColor: Colors.border },
  groupTitle: { marginTop: Spacing.xl, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Colors.border, borderRadius: Radius.sm },
});
