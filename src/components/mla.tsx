import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Colors, glow, Gradients, Radius, Spacing } from '@/constants/theme';
import { MLA } from '@/data/mla';
import { AREAS } from '@/data/services';
import { useT, type StringKey } from '@/i18n';

import { AppText, Card, IconBubble, SectionHeader } from './ui';

/** Round MLA photo (placeholder until a real photo is set in data/mla.ts). */
export function MlaPhoto({ size = 120 }: { size?: number }) {
  return (
    <LinearGradient
      colors={Gradients.gold}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.photoRing, { width: size + 10, height: size + 10, borderRadius: (size + 10) / 2 }]}>
      <View style={{ padding: 2, borderRadius: size, backgroundColor: '#fff' }}>
      {MLA.photo ? (
        <Image
          source={MLA.photo}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          contentFit="cover"
          contentPosition="top"
          accessibilityLabel="MLA photo"
        />
      ) : (
        <View style={[styles.photoPlaceholder, { width: size, height: size, borderRadius: size / 2 }]}>
          <Ionicons name="person" size={size * 0.55} color={Colors.navy} />
        </View>
      )}
      </View>
    </LinearGradient>
  );
}

/** Bio, key works, service areas and "how it works" — shared by the landing page and the MLA screen. */
export function MlaDetails({ showHowItWorks = true }: { showHowItWorks?: boolean }) {
  const { t, tl } = useT();
  const steps: { icon: 'person-add-outline' | 'create-outline' | 'git-branch-outline' | 'stats-chart-outline'; title: StringKey; body: StringKey }[] = [
    { icon: 'person-add-outline', title: 'how1Title', body: 'how1Body' },
    { icon: 'create-outline', title: 'how2Title', body: 'how2Body' },
    { icon: 'git-branch-outline', title: 'how3Title', body: 'how3Body' },
    { icon: 'stats-chart-outline', title: 'how4Title', body: 'how4Body' },
  ];

  return (
    <View>
      <SectionHeader title={t('mlaProfile')} />
      <Card>
        <AppText size={14} color={Colors.text}>
          {t('aboutBody')}
        </AppText>
      </Card>

      <SectionHeader title={t('keyWorks')} />
      <Card style={{ gap: Spacing.md }}>
        {MLA.works.map((w, i) => (
          <View key={i} style={styles.workRow}>
            <Ionicons name="checkmark-circle" size={20} color={Colors.green} />
            <AppText size={14} style={{ flex: 1 }}>
              {tl(w)}
            </AppText>
          </View>
        ))}
      </Card>

      <SectionHeader title={t('serviceAreas')} />
      <View style={styles.areas}>
        {AREAS.map((a) => (
          <Card key={a} style={styles.areaCard}>
            <IconBubble name="location" color={Colors.primary} bg={Colors.primarySoft} size={40} />
            <AppText weight="bold" align="center">
              {t(`area_${a}`)}
            </AppText>
            <AppText size={11} color={Colors.textMuted} align="center">
              {t('areaOfficeNote')}
            </AppText>
          </Card>
        ))}
      </View>

      {showHowItWorks && (
        <>
          <SectionHeader title={t('howItWorks')} />
          <Card style={{ gap: Spacing.lg }}>
            {steps.map((s, i) => (
              <View key={s.title} style={styles.stepRow}>
                <LinearGradient colors={Gradients.saffron} style={styles.stepNum}>
                  <AppText size={13} weight="bold" color="#fff">
                    {i + 1}
                  </AppText>
                </LinearGradient>
                <View style={{ flex: 1 }}>
                  <AppText weight="semibold">{t(s.title)}</AppText>
                  <AppText size={13} color={Colors.textMuted}>
                    {t(s.body)}
                  </AppText>
                </View>
                <Ionicons name={s.icon} size={22} color={Colors.primary} />
              </View>
            ))}
          </Card>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  photoRing: {
    alignItems: 'center',
    justifyContent: 'center',
    ...glow('#F97316'),
  },
  photoPlaceholder: { backgroundColor: Colors.navySoft, alignItems: 'center', justifyContent: 'center' },
  workRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  areas: { flexDirection: 'row', gap: Spacing.sm },
  areaCard: { flex: 1, alignItems: 'center', gap: 6, padding: Spacing.md },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
