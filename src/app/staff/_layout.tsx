import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, type ComponentProps } from 'react';
import { ActivityIndicator, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { useT } from '@/i18n';
import { startAutoRefresh, useAppStore, useStaffUser } from '@/store/useAppStore';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon = (active: IconName, inactive: IconName) => {
  const TabIcon = ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <View
      style={{
        width: 52,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? Colors.navySoft : 'transparent',
      }}>
      <Ionicons name={focused ? active : inactive} color={color as string} size={size - 3} />
    </View>
  );
  return TabIcon;
};

/** Staff portal. Admin sees all tabs; operators see only their dashboard, queue and account. */
export default function StaffLayout() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const staff = useStaffUser();
  const staffId = staff?.id;
  useEffect(() => (staffId ? startAutoRefresh() : undefined), [staffId]);
  const urgentCount = useAppStore(
    (s) =>
      s.emergencies.filter((e) => e.status === 'new').length +
      s.requests.filter((r) => r.priority === 'urgent' && r.status === 'registered').length,
  );

  const isStaffSession = useAppStore((s) => !!s.session && s.session.role !== 'citizen');

  if (!isStaffSession) return <Redirect href="/" />;
  if (!staff) {
    // Logged in, but the staff directory has not loaded from the server yet.
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.navy} />
      </View>
    );
  }
  const isAdmin = staff.role === 'admin';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.navy,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: { fontFamily: Fonts.medium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 0,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          height: 66 + insets.bottom,
          paddingTop: 8,
          shadowColor: '#7C4A1E',
          shadowOpacity: 0.1,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -4 },
          elevation: 14,
        },
        sceneStyle: { backgroundColor: Colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: t('tabDashboard'), tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen name="queue" options={{ title: t('tabQueue'), tabBarIcon: icon('file-tray-full', 'file-tray-full-outline') }} />
      <Tabs.Screen
        name="emergencies"
        options={{
          title: t('tabEmergency'),
          tabBarIcon: icon('pulse', 'pulse-outline'),
          href: isAdmin ? undefined : null,
          tabBarActiveTintColor: Colors.red,
          tabBarBadge: urgentCount > 0 ? urgentCount : undefined,
          tabBarBadgeStyle: { backgroundColor: Colors.red, fontSize: 10 },
        }}
      />
      <Tabs.Screen
        name="team"
        options={{ title: t('tabTeam'), tabBarIcon: icon('people', 'people-outline'), href: isAdmin ? undefined : null }}
      />
      <Tabs.Screen name="account" options={{ title: t('tabAccount'), tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
