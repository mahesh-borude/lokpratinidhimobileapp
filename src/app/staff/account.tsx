import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { StaffHeader, useStaffRoleLabel } from '@/components/staff';
import { AppText, Card } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useT } from '@/i18n';
import { LANG_LABELS } from '@/i18n/strings';
import { useAppStore, useStaffUser } from '@/store/useAppStore';
import type { Lang } from '@/types';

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

export default function StaffAccount() {
  const { t, tl, lang } = useT();
  const staff = useStaffUser()!;
  const roleLabel = useStaffRoleLabel();
  const setLang = useAppStore((s) => s.setLang);
  const logout = useAppStore((s) => s.logout);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const canReset = useAppStore((s) => s.demoMode) && staff.role === 'admin';

  const leave = (fn: () => void) => () => {
    fn();
    router.replace('/');
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
      <StaffHeader title={tl(staff.name)} subtitle={`${roleLabel(staff)}\n+91 ${staff.phone}`} />
      <View style={styles.body}>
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
                color={l === lang ? Colors.navy : Colors.textMuted}
              />
            </Pressable>
          ))}
        </Card>

        <Card style={{ padding: 0, marginTop: Spacing.xl }}>
          {canReset && (
            <Pressable
              onPress={() =>
                confirm(t('logoutConfirm'), t('resetDemo'), t('cancel'), () => {
                  resetDemo()
                    .then(() => router.replace('/'))
                    .catch(() => {});
                })
              }
              style={[styles.row, styles.rowBorder]}>
              <Ionicons name="refresh-outline" size={20} color={Colors.navy} />
              <AppText style={{ flex: 1 }}>{t('resetDemo')}</AppText>
            </Pressable>
          )}
          <Pressable
            onPress={() => confirm(t('logoutConfirm'), t('logout'), t('cancel'), leave(logout))}
            style={[styles.row, canReset && styles.rowBorder]}>
            <Ionicons name="log-out-outline" size={20} color={Colors.red} />
            <AppText style={{ flex: 1 }} color={Colors.red}>
              {t('logout')}
            </AppText>
          </Pressable>
        </Card>
        <AppText size={11} color={Colors.textMuted} align="center" style={{ marginTop: Spacing.xl }}>
          {t('demoNote')}
        </AppText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: Spacing.lg },
  groupTitle: { marginTop: Spacing.xl, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: 14 },
  rowBorder: { borderTopWidth: 1, borderTopColor: Colors.border },
});
