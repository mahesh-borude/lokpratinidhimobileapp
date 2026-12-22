import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguageToggle, RequestCard, ServiceTile } from '@/components/domain';
import { MlaPhoto } from '@/components/mla';
import { AppText, Button, Card, GradientHeader, Reveal, SectionHeader } from '@/components/ui';
import { Colors, glow, Gradients, Radius, Shadow, Spacing } from '@/constants/theme';
import { NOTICES } from '@/data/mock';
import { SERVICES } from '@/data/services';
import { useT } from '@/i18n';
import { useAppStore, useCitizen } from '@/store/useAppStore';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t, tl } = useT();
  const citizen = useCitizen();
  const allRequests = useAppStore((s) => s.requests);
  const requests = useMemo(() => allRequests.filter((r) => r.citizenPhone === citizen?.phone), [allRequests, citizen?.phone]);
  const readIds = useAppStore((s) => s.readNoticeIds);
  const latestNotice = NOTICES[0];
  const hasUnread = NOTICES.some((n) => !readIds.includes(n.id));

  const raise = (service?: string) => {
    router.push(service ? { pathname: '/raise', params: { service } } : '/raise');
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <GradientHeader style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <View style={styles.headerRow}>
          <View style={styles.logo}>
            <Ionicons name="flag" size={20} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText size={12} color="rgba(255,255,255,0.85)">
              {t('hello')}
            </AppText>
            <AppText size={18} weight="bold" color="#fff" numberOfLines={1}>
              {citizen?.name ?? t('guestCitizen')}
            </AppText>
          </View>
          <Pressable onPress={() => router.push('/home/notifications')} style={styles.bell} hitSlop={8}>
            <Ionicons name="notifications-outline" size={22} color="#fff" />
            {hasUnread && <View style={styles.bellDot} />}
          </Pressable>
        </View>
        <View style={[styles.headerRow, { marginTop: Spacing.md }]}>
          <View style={styles.noticePill}>
            <Ionicons name="megaphone-outline" size={14} color="#fff" />
            <AppText size={12} color="#fff" numberOfLines={1} style={{ flexShrink: 1 }}>
              {tl(latestNotice.title)}
            </AppText>
          </View>
          <LanguageToggle dark />
        </View>
      </GradientHeader>

      <View style={styles.body}>
        {/* MLA card */}
        <Reveal>
        <Card style={styles.mlaCard} onPress={() => router.push('/mla')}>
          <MlaPhoto size={56} />
          <View style={{ flex: 1 }}>
            <AppText size={11} weight="semibold" color={Colors.primaryDark}>
              {t('constituency')}
            </AppText>
            <AppText size={16} weight="bold">
              {t('mlaName')}
            </AppText>
            <AppText size={12} color={Colors.textMuted}>
              {t('mlaSubtitle')}
            </AppText>
          </View>
          <View style={styles.chevronBubble}>
            <Ionicons name="chevron-forward" size={16} color={Colors.primaryDark} />
          </View>
        </Card>
        </Reveal>

        {/* Primary actions */}
        <Reveal index={1} style={styles.actionsRow}>
          <Button title={t('newRequest')} icon="add-circle-outline" onPress={() => raise()} style={{ flex: 1 }} />
          <Button
            title={t('viewMyRequests')}
            icon="list-outline"
            variant="outline"
            onPress={() => router.push('/home/requests')}
            style={{ flex: 1 }}
          />
        </Reveal>

        {/* Emergency */}
        <Reveal index={2}>
        <Pressable onPress={() => router.push('/emergency')} style={({ pressed }) => [styles.emergencyOuter, pressed && { transform: [{ scale: 0.98 }] }]}>
          <LinearGradient colors={Gradients.red} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emergency}>
          <View style={styles.emergencyIcon}>
            <Ionicons name="pulse" size={26} color={Colors.red} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText weight="bold" color="#fff" size={16}>
              {t('emergencyCardTitle')}
            </AppText>
            <AppText size={12} color="rgba(255,255,255,0.9)">
              {t('emergencyCardBody')}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>
        </Reveal>

        {/* Services grid */}
        <SectionHeader title={t('chooseService')} action={t('seeAll')} onAction={() => router.push('/home/services')} />
        <View style={styles.grid}>
          {SERVICES.map((s, i) => (
            <Reveal key={s.id} index={3 + i} style={styles.gridItem}>
              <ServiceTile service={s} onPress={() => raise(s.id)} />
            </Reveal>
          ))}
          <Reveal index={3 + SERVICES.length} style={styles.gridItem}>
            <Card onPress={() => router.push('/home/services')} style={[styles.moreTile]}>
              <Ionicons name="apps-outline" size={26} color={Colors.primary} />
              <AppText size={13} weight="semibold" color={Colors.primaryDark}>
                {t('seeAll')}
              </AppText>
            </Card>
          </Reveal>
        </View>

        {/* Recent requests */}
        <SectionHeader title={t('recentRequests')} action={t('seeAll')} onAction={() => router.push('/home/requests')} />
        <View style={{ gap: Spacing.sm }}>
          {requests.slice(0, 3).map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </View>

        {/* Stats */}
        <LinearGradient colors={Gradients.saffronSoft} style={styles.statsRow}>
          <Stat value="12,400+" label={t('statsResolved')} />
          <View style={styles.statDivider} />
          <Stat value="18,400+" label={t('statsCitizens')} />
          <View style={styles.statDivider} />
          <Stat value={t('statsResponseValue')} label={t('statsResponse')} />
        </LinearGradient>

        {/* Help */}
        <Card style={styles.help}>
          <AppText weight="bold">{t('helpContact')}</AppText>
          <View style={styles.helpRow}>
            <Ionicons name="location-outline" size={16} color={Colors.textMuted} />
            <AppText size={13} color={Colors.textMuted}>
              {t('office')}
            </AppText>
          </View>
          <View style={styles.helpRow}>
            <Ionicons name="time-outline" size={16} color={Colors.textMuted} />
            <AppText size={13} color={Colors.textMuted}>
              {t('officeHours')}
            </AppText>
          </View>
          <Button
            small
            variant="outline"
            icon="call-outline"
            title={t('helpline')}
            onPress={() => Linking.openURL('tel:0000000000')}
            style={{ marginTop: 4, alignSelf: 'flex-start' }}
          />
        </Card>
        <AppText size={11} color={Colors.textMuted} align="center" style={{ marginTop: Spacing.lg }}>
          {t('demoNote')}
        </AppText>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <AppText size={18} weight="bold" color={Colors.primaryDark}>
        {value}
      </AppText>
      <AppText size={11} color={Colors.textMuted} align="center">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 56,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.card,
  },
  bell: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FDE047',
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  noticePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  body: { paddingHorizontal: Spacing.lg, marginTop: -40 },
  mlaCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, ...Shadow.raised },
  chevronBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg },
  emergencyOuter: { marginTop: Spacing.lg, borderRadius: Radius.xl, backgroundColor: Colors.red, ...glow(Colors.red) },
  emergency: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  emergencyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  gridItem: { width: '31.8%' },
  moreTile: {
    minHeight: 110,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primarySoft,
    borderColor: '#FBD9C2',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: Spacing.xxl,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#FBD9C2',
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statDivider: { width: 1, height: 32, backgroundColor: '#F6C9A8' },
  help: { marginTop: Spacing.lg, gap: 6 },
  helpRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
