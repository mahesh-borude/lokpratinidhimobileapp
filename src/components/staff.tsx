import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Gradients, Radius, Spacing } from '@/constants/theme';
import { getService } from '@/data/services';
import { useT } from '@/i18n';
import type { RequestStatus, ServiceRequest, Staff } from '@/types';

import { LanguageToggle } from './domain';
import { AppText, GradientHeader } from './ui';

/** "Admin" or "Area officer · Omerga · Community requests" */
export function useStaffRoleLabel() {
  const { t, tl } = useT();
  return (staff: Staff) => {
    if (staff.role === 'admin') return t('roleAdmin');
    const svc = getService(staff.service);
    return `${t('roleOperator')} · ${t(`area_${staff.area!}`)} · ${svc ? tl(svc.title) : ''}`;
  };
}

/** Navy header used on every staff tab, so staff screens are visibly different from the citizen app. */
export function StaffHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  return (
    <GradientHeader colors={Gradients.navy} style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
      <View style={styles.row}>
        <View style={styles.portalPill}>
          <Ionicons name="briefcase" size={12} color="#fff" />
          <AppText size={11} weight="semibold" color="#fff">
            {t('staffPortal')}
          </AppText>
        </View>
        <LanguageToggle dark />
      </View>
      <AppText size={22} weight="bold" color="#fff" style={{ marginTop: Spacing.sm }}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText size={13} color="rgba(255,255,255,0.85)">
          {subtitle}
        </AppText>
      ) : null}
      {children}
    </GradientHeader>
  );
}

export type QueueFilter = 'new' | 'active' | 'resolved' | 'rejected' | 'all';

export const FILTER_STATUSES: Record<QueueFilter, RequestStatus[] | null> = {
  new: ['registered'],
  active: ['approved', 'in_progress'],
  resolved: ['resolved'],
  rejected: ['rejected'],
  all: null,
};

export const matchesFilter = (r: ServiceRequest, f: QueueFilter) => {
  const statuses = FILTER_STATUSES[f];
  return !statuses || statuses.includes(r.status);
};

/** Urgent first, then newest first. */
export const byPriority = (a: ServiceRequest, b: ServiceRequest) =>
  (a.priority === 'urgent' ? 0 : 1) - (b.priority === 'urgent' ? 0 : 1) || b.createdAt.localeCompare(a.createdAt);

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
});
