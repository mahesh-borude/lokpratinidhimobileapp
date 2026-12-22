import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { StaffRequestCard } from '@/components/domain';
import { byPriority, StaffHeader } from '@/components/staff';
import { AppText, Button, Card, EmptyState, SectionHeader } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { isOpen } from '@/data/services';
import { formatDate, useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { EmergencyRequest, EmergencyStatus } from '@/types';

const TYPE_ICON = { ambulance: 'car', hospital: 'business', medicine: 'medical' } as const;

const STATUS_COLOR: Record<EmergencyStatus, { color: string; bg: string }> = {
  new: { color: Colors.red, bg: Colors.redSoft },
  acknowledged: { color: Colors.amber, bg: Colors.amberSoft },
  closed: { color: Colors.green, bg: Colors.greenSoft },
};

/** Admin only: emergency (108-style) requests + healthcare service requests, which skip area operators. */
export default function StaffEmergencies() {
  const { t } = useT();
  const emergencies = useAppStore((s) => s.emergencies);
  const allRequests = useAppStore((s) => s.requests);
  const health = useMemo(
    () => allRequests.filter((r) => r.priority === 'urgent').sort((a, b) => Number(!isOpen(a.status)) - Number(!isOpen(b.status)) || byPriority(a, b)),
    [allRequests],
  );
  const sortedEmergencies = useMemo(
    () => [...emergencies].sort((a, b) => order(a.status) - order(b.status) || b.createdAt.localeCompare(a.createdAt)),
    [emergencies],
  );

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <StaffHeader title={t('emergencyQueue')} subtitle={t('urgentAlertBody')} />
      <View style={styles.body}>
        <SectionHeader title={t('emergencyQueue')} />
        {sortedEmergencies.length === 0 ? (
          <EmptyState icon="pulse-outline" title={t('noEmergencies')} />
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {sortedEmergencies.map((e) => (
              <EmergencyCard key={e.id} e={e} />
            ))}
          </View>
        )}

        <SectionHeader title={t('healthRequests')} />
        {health.length === 0 ? (
          <EmptyState icon="medkit-outline" title={t('noEmergencies')} />
        ) : (
          <View style={{ gap: Spacing.sm }}>
            {health.map((r) => (
              <StaffRequestCard key={r.id} request={r} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const order = (s: EmergencyStatus) => ({ new: 0, acknowledged: 1, closed: 2 })[s];

function EmergencyCard({ e }: { e: EmergencyRequest }) {
  const { t, lang } = useT();
  const setStatus = useAppStore((s) => s.setEmergencyStatus);
  const sc = STATUS_COLOR[e.status];
  return (
    <Card style={[styles.card, e.status === 'new' && { borderColor: '#F5B5B5', backgroundColor: '#FFF8F8' }]}>
      <View style={styles.row}>
        <View style={styles.typeIcon}>
          <Ionicons name={TYPE_ICON[e.type]} size={22} color={Colors.red} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText weight="bold">
            {t(`emg_${e.type}`)} · {e.patientName}
          </AppText>
          <AppText size={12} color={Colors.textMuted}>
            {e.id} · {formatDate(e.createdAt, lang)}
          </AppText>
        </View>
        <View style={[styles.status, { backgroundColor: sc.bg }]}>
          <AppText size={11} weight="semibold" color={sc.color}>
            {t(`emgStatus_${e.status}`)}
          </AppText>
        </View>
      </View>
      <View style={styles.info}>
        <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
        <AppText size={13} style={{ flex: 1 }}>
          {e.location}
        </AppText>
      </View>
      {e.details ? (
        <AppText size={13} color={Colors.text} style={styles.details}>
          {e.details}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        <Button small variant="danger" icon="call" title={`${t('call')} ${e.phone}`} onPress={() => Linking.openURL(`tel:${e.phone}`)} style={{ flex: 1 }} />
        {e.status === 'new' && (
          <Button small variant="secondary" title={t('acknowledge')} onPress={() => setStatus(e.id, 'acknowledged').catch(() => {})} style={{ flex: 1 }} />
        )}
        {e.status === 'acknowledged' && (
          <Button small variant="outline" icon="checkmark" title={t('closeCase')} onPress={() => setStatus(e.id, 'closed').catch(() => {})} style={{ flex: 1 }} />
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.lg },
  card: { gap: Spacing.sm, padding: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  typeIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.redSoft, alignItems: 'center', justifyContent: 'center' },
  status: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill },
  info: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  details: { backgroundColor: Colors.graySoft, padding: Spacing.sm, borderRadius: Radius.sm },
  actions: { flexDirection: 'row', gap: Spacing.sm },
});
