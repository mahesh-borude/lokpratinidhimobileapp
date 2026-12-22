import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { RequestCard } from '@/components/domain';
import { ScreenTitle } from '@/components/screen-title';
import { Button, Chip, EmptyState, Reveal } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { isOpen } from '@/data/services';
import { useT, type StringKey } from '@/i18n';
import { useAppStore, useCitizen } from '@/store/useAppStore';

type Filter = 'all' | 'active' | 'resolved';
const FILTERS: { key: Filter; label: StringKey }[] = [
  { key: 'all', label: 'filterAll' },
  { key: 'active', label: 'filterActive' },
  { key: 'resolved', label: 'filterResolved' },
];

export default function RequestsScreen() {
  const { t } = useT();
  const citizen = useCitizen();
  const allRequests = useAppStore((s) => s.requests);
  const refresh = useAppStore((s) => s.refresh);
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refresh()
      .catch(() => {})
      .finally(() => setRefreshing(false));
  }, [refresh]);
  const requests = useMemo(() => allRequests.filter((r) => r.citizenPhone === citizen?.phone), [allRequests, citizen?.phone]);
  const [filter, setFilter] = useState<Filter>('all');

  const data = useMemo(() => {
    if (filter === 'active') return requests.filter((r) => isOpen(r.status));
    if (filter === 'resolved') return requests.filter((r) => !isOpen(r.status));
    return requests;
  }, [requests, filter]);

  const counts: Record<Filter, number> = {
    all: requests.length,
    active: requests.filter((r) => isOpen(r.status)).length,
    resolved: requests.filter((r) => !isOpen(r.status)).length,
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenTitle title={t('myRequestsTitle')} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={`${t(f.label)} (${counts[f.key]})`}
              selected={filter === f.key}
              onPress={() => setFilter(f.key)}
            />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={data}
        keyExtractor={(r) => r.id}
        renderItem={({ item, index }) => (
          <Reveal index={Math.min(index, 8)}>
            <RequestCard request={item} />
          </Reveal>
        )}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title={t('noRequests')}
            body={t('noRequestsBody')}
            action={
              <Button
                title={t('newRequest')}
                icon="add-circle-outline"
                onPress={() => router.push('/raise')}
              />
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  filters: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, gap: Spacing.sm },
  list: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, paddingBottom: 32 },
});
