import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ScreenTitle } from '@/components/screen-title';
import { AppText, Card, IconBubble, Reveal } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { SERVICES } from '@/data/services';
import { useT } from '@/i18n';

export default function ServicesScreen() {
  const { t, tl } = useT();
  const open = (service: string) => {
    router.push({ pathname: '/raise', params: { service } });
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenTitle title={t('servicesTitle')} subtitle={t('servicesSubtitle')} />
      <ScrollView contentContainerStyle={styles.list}>
        {SERVICES.map((s, i) => (
          <Reveal key={s.id} index={i}>
          <Card onPress={() => open(s.id)} style={styles.card}>
            <View style={styles.row}>
              <IconBubble name={s.icon} color={s.color} bg={s.soft} size={52} />
              <View style={{ flex: 1 }}>
                <AppText size={16} weight="bold">
                  {tl(s.title)}
                </AppText>
                <AppText size={13} color={Colors.textMuted}>
                  {tl(s.description)}
                </AppText>
              </View>
            </View>
            <View style={styles.tags}>
              {s.subTypes.slice(0, 4).map((st) => (
                <View key={st.key} style={[styles.tag, { backgroundColor: s.soft }]}>
                  <AppText size={11} weight="medium" color={s.color}>
                    {tl(st.label)}
                  </AppText>
                </View>
              ))}
            </View>
            <View style={styles.cta}>
              <AppText size={13} weight="semibold" color={Colors.primaryDark}>
                {t('raiseForThis')}
              </AppText>
              <Ionicons name="arrow-forward" size={16} color={Colors.primaryDark} />
            </View>
          </Card>
          </Reveal>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: Spacing.lg, gap: Spacing.md, paddingBottom: 32 },
  card: { gap: Spacing.md },
  row: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
});
