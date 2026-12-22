import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MlaDetails, MlaPhoto } from '@/components/mla';
import { AppText } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { useT } from '@/i18n';

export default function MlaScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  return (
    <ScrollView contentContainerStyle={{ padding: Spacing.lg, paddingBottom: insets.bottom + 32 }}>
      <View style={styles.head}>
        <MlaPhoto size={110} />
        <AppText size={22} weight="bold" align="center" style={{ marginTop: Spacing.md }}>
          {t('mlaName')}
        </AppText>
        <AppText size={13} weight="semibold" color={Colors.primaryDark} align="center">
          {t('mlaRole')} · {t('constituency')}
        </AppText>
      </View>
      <MlaDetails showHowItWorks={false} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', marginTop: Spacing.sm },
});
