import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { StaffHeader } from '@/components/staff';
import { AppText, Card, IconBubble, SectionHeader } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { AREAS, getService } from '@/data/services';
import { toLocalDigits, useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';
import type { Staff } from '@/types';

/** Admin only: the admin + 12 area officers, with their open workload. ✎ edits a name / number. */
export default function StaffTeam() {
  const { t, tl, lang } = useT();
  const requests = useAppStore((s) => s.requests);
  const directory = useAppStore((s) => s.staff);
  const admins = directory.filter((s) => s.role === 'admin');

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <StaffHeader title={t('teamTitle')} subtitle={t('teamSubtitle')} />
      <View style={styles.body}>
        <AppText size={12} color={Colors.textMuted} style={{ marginTop: Spacing.md }}>
          {t('teamEditHint')}
        </AppText>

        <SectionHeader title={t('roleAdmin')} />
        <Card style={{ padding: 0 }}>
          {admins.map((a, i) => (
            <View key={a.id} style={[styles.row, i > 0 && styles.rowBorder]}>
              <IconBubble name="shield-checkmark" color={Colors.navy} bg={Colors.navySoft} size={40} />
              <View style={{ flex: 1 }}>
                <AppText weight="semibold">{tl(a.name)}</AppText>
                <AppText size={12} color={Colors.textMuted}>
                  {a.phone}
                </AppText>
              </View>
              <EditButton staff={a} />
            </View>
          ))}
        </Card>

        {AREAS.map((area) => (
          <View key={area}>
            <SectionHeader title={`${t(`area_${area}`)}`} />
            <Card style={{ padding: 0 }}>
              {directory
                .filter((o) => o.role === 'operator' && o.area === area)
                .map((o, i) => {
                  const svc = getService(o.service)!;
                  const pending = requests.filter((r) => r.assignedTo === o.id && r.status === 'registered').length;
                  return (
                    <Pressable
                      key={o.id}
                      onPress={() => router.push({ pathname: '/staff/queue', params: { filter: 'all', area } })}
                      style={[styles.row, i > 0 && styles.rowBorder]}>
                      <IconBubble name={svc.icon} color={svc.color} bg={svc.soft} size={40} />
                      <View style={{ flex: 1 }}>
                        <AppText weight="semibold">{tl(o.name)}</AppText>
                        <AppText size={12} color={Colors.textMuted} numberOfLines={1}>
                          {tl(svc.title)} · {o.phone}
                        </AppText>
                      </View>
                      {pending > 0 && (
                        <View style={styles.pending}>
                          <AppText size={11} weight="bold" color={Colors.blue}>
                            {toLocalDigits(String(pending), lang)} {t('kpiNew')}
                          </AppText>
                        </View>
                      )}
                      <Pressable onPress={() => Linking.openURL(`tel:${o.phone}`)} hitSlop={8} style={styles.iconBtn}>
                        <Ionicons name="call-outline" size={18} color={Colors.navy} />
                      </Pressable>
                      <EditButton staff={o} />
                    </Pressable>
                  );
                })}
            </Card>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function EditButton({ staff }: { staff: Staff }) {
  return (
    <Pressable onPress={() => router.push(`/officer/${staff.id}`)} hitSlop={8} style={styles.iconBtn}>
      <Ionicons name="create-outline" size={18} color={Colors.navy} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  rowBorder: { borderTopWidth: 1, borderTopColor: Colors.border },
  pending: { backgroundColor: Colors.blueSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill },
  iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.navySoft, alignItems: 'center', justifyContent: 'center' },
});
