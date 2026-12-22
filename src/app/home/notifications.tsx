import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ScreenTitle } from '@/components/screen-title';
import { AppText, Card, EmptyState, IconBubble, Reveal } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { NOTICES } from '@/data/mock';
import { formatDate, useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { Notice } from '@/types';

const KIND_STYLE: Record<Notice['kind'], { icon: 'calendar-outline' | 'leaf-outline' | 'school-outline' | 'information-circle-outline'; color: string; bg: string }> = {
  event: { icon: 'calendar-outline', color: Colors.red, bg: Colors.redSoft },
  scheme: { icon: 'leaf-outline', color: Colors.amber, bg: Colors.amberSoft },
  education: { icon: 'school-outline', color: Colors.purple, bg: Colors.purpleSoft },
  update: { icon: 'information-circle-outline', color: Colors.blue, bg: Colors.blueSoft },
};

export default function NotificationsScreen() {
  const { t, tl, lang } = useT();
  const readIds = useAppStore((s) => s.readNoticeIds);
  const markRead = useAppStore((s) => s.markNoticesRead);
  // Snapshot of unread ids when the screen opens, so "new" dots stay visible during this visit.
  const [unreadOnOpen, setUnreadOnOpen] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      const unread = NOTICES.filter((n) => !useAppStore.getState().readNoticeIds.includes(n.id)).map((n) => n.id);
      setUnreadOnOpen(unread);
      if (unread.length) markRead(unread);
    }, [markRead]),
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenTitle title={t('noticesTitle')} />
      <FlatList
        data={NOTICES}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        extraData={readIds}
        ListEmptyComponent={<EmptyState icon="notifications-off-outline" title={t('noNotices')} />}
        renderItem={({ item, index }) => {
          const k = KIND_STYLE[item.kind];
          const isNew = unreadOnOpen.includes(item.id);
          return (
            <Reveal index={Math.min(index, 8)}>
            <Card style={styles.card}>
              <IconBubble name={k.icon} color={k.color} bg={k.bg} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.titleRow}>
                  <AppText size={12} color={Colors.textMuted}>
                    {formatDate(item.date, lang)}
                  </AppText>
                  {isNew && <View style={styles.newDot} />}
                </View>
                <AppText weight="bold">{tl(item.title)}</AppText>
                <AppText size={13} color={Colors.textMuted}>
                  {tl(item.body)}
                </AppText>
              </View>
            </Card>
            </Reveal>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.md },
  card: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  newDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
});
