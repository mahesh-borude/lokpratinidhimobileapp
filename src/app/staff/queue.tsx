import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { StaffRequestCard } from '@/components/domain';
import { byPriority, FILTER_STATUSES, matchesFilter, StaffHeader, useStaffRoleLabel, type QueueFilter } from '@/components/staff';
import { Chip, EmptyState, Reveal } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { AREAS } from '@/data/services';
import { useT, type StringKey } from '@/i18n';
import { useAppStore, useStaffUser, visibleTo } from '@/store/useAppStore';
import type { AreaId } from '@/types';

const FILTERS: { key: QueueFilter; label: StringKey }[] = [
  { key: 'new', label: 'kpiNew' },
  { key: 'active', label: 'kpiActive' },
  { key: 'resolved', label: 'kpiResolved' },
  { key: 'rejected', label: 'kpiRejected' },
  { key: 'all', label: 'filterAll' },
];

export default function StaffQueue() {
  const { t } = useT();
  const staff = useStaffUser()!;
  const roleLabel = useStaffRoleLabel();
  const allRequests = useAppStore((s) => s.requests);
  const refresh = useAppStore((s) => s.refresh);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refresh()
      .catch(() => {})
      .finally(() => setRefreshing(false));
  }, [refresh]);
  const params = useLocalSearchParams<{ filter?: string; area?: string }>();

  // Filters live in the URL so the dashboard can deep-link into the queue.
  const filter: QueueFilter = params.filter && params.filter in FILTER_STATUSES ? (params.filter as QueueFilter) : 'new';
  const area = AREAS.includes(params.area as AreaId) ? (params.area as AreaId) : undefined;

  const mine = useMemo(() => visibleTo(staff, allRequests), [staff, allRequests]);
  const inArea = useMemo(() => (area ? mine.filter((r) => r.area === area) : mine), [mine, area]);
  const data = useMemo(() => inArea.filter((r) => matchesFilter(r, filter)).sort(byPriority), [inArea, filter]);

  return (
    <View style={{ flex: 1 }}>
      <StaffHeader title={t('queueTitle')} subtitle={roleLabel(staff)} />
      <View style={styles.filtersWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={`${t(f.label)} (${inArea.filter((r) => matchesFilter(r, f.key)).length})`}
              selected={filter === f.key}
              color={Colors.navy}
              onPress={() => router.setParams({ filter: f.key })}
            />
          ))}
        </ScrollView>
        {staff.role === 'admin' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <Chip
              label={t('allAreas')}
              icon="globe-outline"
              selected={!area}
              color={Colors.primary}
              onPress={() => router.setParams({ area: '' })}
            />
            {AREAS.map((a) => (
              <Chip
                key={a}
                label={t(`area_${a}`)}
                icon="location-outline"
                selected={area === a}
                color={Colors.primary}
                onPress={() => router.setParams({ area: a })}
              />
            ))}
          </ScrollView>
        )}
      </View>
      <FlatList
        data={data}
        keyExtractor={(r) => r.id}
        renderItem={({ item, index }) => (
          <Reveal index={Math.min(index, 8)}>
            <StaffRequestCard request={item} />
          </Reveal>
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<EmptyState icon="file-tray-outline" title={t('noQueue')} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filtersWrap: { backgroundColor: Colors.surface, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: Spacing.sm },
  filters: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.sm },
  list: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: 32 },
});
