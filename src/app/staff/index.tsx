import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { StaffRequestCard } from '@/components/domain';
import { byPriority, StaffHeader, useStaffRoleLabel, type QueueFilter } from '@/components/staff';
import { AppText, Card, EmptyState, IconBubble, Reveal, SectionHeader } from '@/components/ui';
import { Colors, glow, Gradients, Radius, Spacing } from '@/constants/theme';
import { AREAS, isOpen, SERVICES } from '@/data/services';
import { toLocalDigits, useT } from '@/i18n';
import { useAppStore, useStaffUser, visibleTo } from '@/store/useAppStore';
import type { ServiceRequest } from '@/types';

export default function StaffDashboard() {
  const { t, tl, lang } = useT();
  const staff = useStaffUser()!;
  const roleLabel = useStaffRoleLabel();
  const allRequests = useAppStore((s) => s.requests);
  const emergencies = useAppStore((s) => s.emergencies);
  const isAdmin = staff.role === 'admin';

  const requests = useMemo(() => visibleTo(staff, allRequests), [staff, allRequests]);
  const counts = countByStatus(requests);
  const awaiting = useMemo(() => requests.filter((r) => r.status === 'registered').sort(byPriority), [requests]);
  const urgentCount =
    emergencies.filter((e) => e.status === 'new').length +
    requests.filter((r) => r.priority === 'urgent' && r.status === 'registered').length;

  const openQueue = (filter: QueueFilter) => router.push({ pathname: '/staff/queue', params: { filter } });
  const n = (v: number) => toLocalDigits(String(v), lang);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <StaffHeader title={`${t('hello')} ${tl(staff.name)}`} subtitle={roleLabel(staff)} />

      <View style={styles.body}>
        <Reveal style={styles.kpis}>
          <Kpi value={n(counts.new)} label={t('kpiNew')} color={Colors.blue} icon="mail-unread-outline" onPress={() => openQueue('new')} />
          <Kpi value={n(counts.active)} label={t('kpiActive')} color={Colors.primaryDark} icon="construct-outline" onPress={() => openQueue('active')} />
          <Kpi value={n(counts.resolved)} label={t('kpiResolved')} color={Colors.green} icon="checkmark-done-outline" onPress={() => openQueue('resolved')} />
          <Kpi value={n(counts.rejected)} label={t('kpiRejected')} color={Colors.red} icon="close-circle-outline" onPress={() => openQueue('rejected')} />
        </Reveal>

        {isAdmin && urgentCount > 0 && (
          <Reveal index={1}>
          <Pressable onPress={() => router.push('/staff/emergencies')} style={({ pressed }) => [styles.alertOuter, pressed && { transform: [{ scale: 0.98 }] }]}>
            <LinearGradient colors={Gradients.red} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.alert}>
            <View style={styles.alertCount}>
              <AppText size={20} weight="bold" color={Colors.red}>
                {n(urgentCount)}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText weight="bold" color="#fff">
                {t('urgentAlertTitle')}
              </AppText>
              <AppText size={12} color="rgba(255,255,255,0.9)">
                {t('urgentAlertBody')}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
            </LinearGradient>
          </Pressable>
          </Reveal>
        )}

        {isAdmin && (
          <>
            <SectionHeader title={t('areaWise')} />
            <Card style={{ gap: Spacing.lg }}>
              {AREAS.map((a) => {
                const list = requests.filter((r) => r.area === a);
                return (
                  <BreakdownRow
                    key={a}
                    icon="location"
                    color={Colors.primary}
                    bg={Colors.primarySoft}
                    label={t(`area_${a}`)}
                    list={list}
                    onPress={() => router.push({ pathname: '/staff/queue', params: { filter: 'all', area: a } })}
                  />
                );
              })}
            </Card>

            <SectionHeader title={t('serviceWise')} />
            <Card style={{ gap: Spacing.lg }}>
              {SERVICES.map((s) => (
                <BreakdownRow
                  key={s.id}
                  icon={s.icon}
                  color={s.color}
                  bg={s.soft}
                  label={tl(s.title)}
                  list={requests.filter((r) => r.service === s.id)}
                />
              ))}
            </Card>
          </>
        )}

        <SectionHeader title={t('awaitingAction')} action={awaiting.length > 5 ? t('seeAll') : undefined} onAction={() => openQueue('new')} />
        {awaiting.length === 0 ? (
          <Card>
            <EmptyState icon="checkmark-done-outline" title={t('allCaughtUp')} />
          </Card>
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {awaiting.slice(0, 5).map((r) => (
              <StaffRequestCard key={r.id} request={r} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function countByStatus(list: ServiceRequest[]) {
  return {
    new: list.filter((r) => r.status === 'registered').length,
    active: list.filter((r) => r.status === 'approved' || r.status === 'in_progress').length,
    resolved: list.filter((r) => r.status === 'resolved').length,
    rejected: list.filter((r) => r.status === 'rejected').length,
  };
}

function Kpi({
  value,
  label,
  color,
  icon,
  onPress,
}: {
  value: string;
  label: string;
  color: string;
  icon: 'mail-unread-outline' | 'construct-outline' | 'checkmark-done-outline' | 'close-circle-outline';
  onPress: () => void;
}) {
  return (
    <Card onPress={onPress} style={styles.kpi}>
      <View style={[styles.kpiAccent, { backgroundColor: color }]} />
      <View style={[styles.kpiIcon, { backgroundColor: `${color}14` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <AppText size={24} weight="bold" color={color}>
        {value}
      </AppText>
      <AppText size={12} color={Colors.textMuted}>
        {label}
      </AppText>
    </Card>
  );
}

function BreakdownRow({
  icon,
  color,
  bg,
  label,
  list,
  onPress,
}: {
  icon: Parameters<typeof IconBubble>[0]['name'];
  color: string;
  bg: string;
  label: string;
  list: ServiceRequest[];
  onPress?: () => void;
}) {
  const { t, lang } = useT();
  const total = list.length;
  const done = list.filter((r) => !isOpen(r.status)).length;
  const pending = total - done;
  const pct = total ? done / total : 0;
  const content = (
    <View style={styles.breakRow}>
      <IconBubble name={icon} color={color} bg={bg} size={36} />
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.breakTop}>
          <AppText weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
            {label}
          </AppText>
          <AppText size={12} color={Colors.textMuted}>
            {t('pendingShort')} {toLocalDigits(String(pending), lang)} / {toLocalDigits(String(total), lang)}
          </AppText>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
        </View>
      </View>
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.lg, marginTop: Spacing.lg },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  kpi: { width: '48.5%', gap: 2, padding: Spacing.md, overflow: 'hidden' },
  kpiAccent: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  kpiIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  alertOuter: { marginTop: Spacing.lg, borderRadius: Radius.xl, backgroundColor: Colors.red, ...glow(Colors.red) },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.xl,
  },
  alertCount: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  breakRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  breakTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  bar: { height: 8, borderRadius: 4, backgroundColor: Colors.graySoft, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
});
