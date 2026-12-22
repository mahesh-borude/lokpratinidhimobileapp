import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LanguageToggle } from '@/components/domain';
import { MlaDetails, MlaPhoto } from '@/components/mla';
import { AppText, Button, Card, GradientHeader, IconBubble, Reveal, SectionHeader } from '@/components/ui';
import { Colors, glow, Gradients, Radius, Shadow, Spacing } from '@/constants/theme';
import { SERVICES } from '@/data/services';
import { useT } from '@/i18n';
import { useAppStore } from '@/store/useAppStore';

/** Public landing page: MLA profile + entry points for citizens and staff. */
export default function LandingScreen() {
  const insets = useSafeAreaInsets();
  const { t, tl } = useT();
  const session = useAppStore((s) => s.session);

  if (session) return <Redirect href={session.role === 'citizen' ? '/home' : '/staff'} />;

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
      {/* Hero */}
      <GradientHeader style={[styles.hero, { paddingTop: insets.top + Spacing.md }]}>
        <View style={styles.topRow}>
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Ionicons name="flag" size={16} color={Colors.primary} />
            </View>
            <AppText size={14} weight="bold" color="#fff">
              {t('appName')}
            </AppText>
          </View>
          <LanguageToggle dark />
        </View>

        <Reveal style={styles.heroBody}>
          <MlaPhoto size={124} />
          <AppText size={24} weight="bold" color="#fff" align="center" style={{ marginTop: Spacing.md }}>
            {t('mlaName')}
          </AppText>
          <View style={styles.rolePill}>
            <AppText size={12} weight="semibold" color={Colors.primaryDark}>
              {t('mlaRole')} · {t('constituency')}
            </AppText>
          </View>
          <AppText size={14} color="rgba(255,255,255,0.92)" align="center" style={{ marginTop: Spacing.sm }}>
            {t('tagline')}
          </AppText>
        </Reveal>
      </GradientHeader>

      <View style={styles.body}>
        {/* Entry points */}
        <Reveal index={1}>
          <Card style={styles.ctaCard}>
            <Button title={t('citizenLogin')} icon="person-circle-outline" onPress={() => router.push('/onboarding')} />
            <Button title={t('staffLogin')} icon="briefcase-outline" variant="outline" onPress={() => router.push('/staff-login')} />
          </Card>
        </Reveal>

        {/* Emergency is reachable without login */}
        <Reveal index={2}>
        <Pressable onPress={() => router.push('/emergency')} style={({ pressed }) => [styles.emergencyOuter, pressed && { transform: [{ scale: 0.98 }] }]}>
          <LinearGradient colors={Gradients.red} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.emergency}>
          <View style={styles.emergencyIcon}>
            <Ionicons name="pulse" size={24} color={Colors.red} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText weight="bold" color="#fff">
              {t('emergencyCardTitle')}
            </AppText>
            <AppText size={12} color="rgba(255,255,255,0.9)">
              {t('emergencyCardBody')}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
          </LinearGradient>
        </Pressable>
        </Reveal>

        {/* Stats */}
        <Reveal index={3}>
          <LinearGradient colors={Gradients.saffronSoft} style={styles.statsRow}>
            <Stat value="12,400+" label={t('statsResolved')} />
            <View style={styles.statDivider} />
            <Stat value="18,400+" label={t('statsCitizens')} />
            <View style={styles.statDivider} />
            <Stat value={t('statsResponseValue')} label={t('statsResponse')} />
          </LinearGradient>
        </Reveal>

        {/* Services */}
        <SectionHeader title={t('servicesTitle')} />
        <View style={{ gap: Spacing.sm }}>
          {SERVICES.map((s, i) => (
            <Reveal key={s.id} index={4 + i}>
            <Card onPress={() => router.push('/onboarding')} style={styles.serviceRow}>
              <IconBubble name={s.icon} color={s.color} bg={s.soft} />
              <View style={{ flex: 1 }}>
                <AppText weight="semibold">{tl(s.title)}</AppText>
                <AppText size={12} color={Colors.textMuted} numberOfLines={2}>
                  {tl(s.description)}
                </AppText>
              </View>
              {s.id === 'health' && (
                <View style={styles.urgentTag}>
                  <AppText size={10} weight="bold" color={Colors.red}>
                    24×7
                  </AppText>
                </View>
              )}
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </Card>
            </Reveal>
          ))}
        </View>

        <MlaDetails />

        {/* Contact */}
        <Card style={styles.help}>
          <AppText weight="bold">{t('helpContact')}</AppText>
          <View style={styles.helpRow}>
            <Ionicons name="location-outline" size={16} color={Colors.textMuted} />
            <AppText size={13} color={Colors.textMuted}>
              {t('office')}
            </AppText>
          </View>
          <View style={styles.helpRow}>
            <Ionicons name="time-outline" size={16} color={Colors.textMuted} />
            <AppText size={13} color={Colors.textMuted}>
              {t('officeHours')}
            </AppText>
          </View>
          <Button
            small
            variant="outline"
            icon="call-outline"
            title={t('helpline')}
            onPress={() => Linking.openURL('tel:0000000000')}
            style={{ marginTop: 4, alignSelf: 'flex-start' }}
          />
        </Card>

        <Button
          title={t('citizenLogin')}
          icon="arrow-forward-circle-outline"
          onPress={() => router.push('/onboarding')}
          style={{ marginTop: Spacing.xl }}
        />
        <AppText size={11} color={Colors.textMuted} align="center" style={{ marginTop: Spacing.lg }}>
          {t('demoNote')}
        </AppText>
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <AppText size={18} weight="bold" color={Colors.primaryDark}>
        {value}
      </AppText>
      <AppText size={11} color={Colors.textMuted} align="center">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 64,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  logo: { width: 30, height: 30, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  heroBody: { alignItems: 'center', marginTop: Spacing.xl },
  rolePill: {
    marginTop: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    ...Shadow.card,
  },
  body: { paddingHorizontal: Spacing.lg, marginTop: -40 },
  ctaCard: { gap: Spacing.sm, ...Shadow.raised },
  emergencyOuter: { marginTop: Spacing.lg, borderRadius: Radius.xl, backgroundColor: Colors.red, ...glow(Colors.red) },
  emergency: {
    borderRadius: Radius.xl,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  emergencyIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  statsRow: {
    flexDirection: 'row',
    marginTop: Spacing.lg,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: '#FBD9C2',
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  statDivider: { width: 1, height: 32, backgroundColor: '#F6C9A8' },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  urgentTag: { backgroundColor: Colors.redSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill },
  help: { marginTop: Spacing.xxl, gap: 6 },
  helpRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
