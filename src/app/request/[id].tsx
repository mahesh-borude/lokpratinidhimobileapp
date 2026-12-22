import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RequestTimeline, StatusBadge, UrgentBadge } from '@/components/domain';
import { AppText, Button, Card, EmptyState, IconBubble } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { getService } from '@/data/services';
import { fileUrl } from '@/api/client';
import { formatDate, useT } from '@/i18n';
import { useAppStore, useStaffMember } from '@/store/useAppStore';

export default function RequestDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tl, lang } = useT();
  const request = useAppStore((s) => s.requests.find((r) => r.id === id));
  const officer = useStaffMember(request?.assignedTo);

  if (!request) {
    return <EmptyState icon="alert-circle-outline" title={t('notFound')} />;
  }

  const svc = getService(request.service);
  const sub = svc?.subTypes.find((s) => s.key === request.subType);

  return (
    <>
      <Stack.Screen options={{ title: request.id }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <Card style={{ gap: Spacing.md }}>
          <View style={styles.headRow}>
            {svc && <IconBubble name={svc.icon} color={svc.color} bg={svc.soft} size={48} />}
            <View style={{ flex: 1 }}>
              <AppText size={18} weight="bold">
                {request.title}
              </AppText>
              <AppText size={12} color={Colors.textMuted}>
                {svc ? tl(svc.title) : ''}
                {sub ? ` · ${tl(sub.label)}` : ''}
              </AppText>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <StatusBadge status={request.status} />
            {request.priority === 'urgent' && <UrgentBadge />}
          </View>
          <AppText color={Colors.text}>{request.description}</AppText>
          <View style={styles.meta}>
            <Meta icon="pricetag-outline" label={t('requestNo')} value={request.id} />
            <Meta icon="calendar-outline" label={t('submittedOn')} value={formatDate(request.createdAt, lang)} />
            <Meta icon="location-outline" label={t('area')} value={`${request.village}, ${t(`area_${request.area}`)}`} />
            {officer && (
              <Meta
                icon="person-outline"
                label={t('assignedTo')}
                value={`${tl(officer.name)} (${officer.role === 'admin' ? t('roleAdmin') : t('roleOperator')})`}
              />
            )}
          </View>
        </Card>

        {request.attachments.length > 0 && (
          <>
            <AppText weight="bold" style={styles.sectionTitle}>
              {t('attachments')}
            </AppText>
            <View style={styles.photos}>
              {request.attachments.map((uri) => (
                <Image key={uri} source={{ uri: fileUrl(uri) }} style={styles.photo} contentFit="cover" />
              ))}
            </View>
          </>
        )}

        <AppText weight="bold" style={styles.sectionTitle}>
          {t('progress')}
        </AppText>
        <RequestTimeline request={request} />

        <Button
          title={t('callOffice')}
          variant="outline"
          icon="call-outline"
          onPress={() => Linking.openURL('tel:0000000000')}
          style={{ marginTop: Spacing.xl }}
        />
      </ScrollView>
    </>
  );
}

function Meta({ icon, label, value }: { icon: 'pricetag-outline' | 'calendar-outline' | 'location-outline' | 'person-outline'; label: string; value: string }) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={16} color={Colors.textMuted} />
      <AppText size={12} color={Colors.textMuted} style={{ width: 110 }}>
        {label}
      </AppText>
      <AppText size={13} weight="medium" style={{ flex: 1 }}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg },
  headRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  meta: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.md, gap: Spacing.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sectionTitle: { marginTop: Spacing.xl, marginBottom: Spacing.sm },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  photo: { width: 96, height: 96, borderRadius: Radius.md },
});
