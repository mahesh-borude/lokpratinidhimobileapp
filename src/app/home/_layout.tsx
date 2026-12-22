import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect, type ComponentProps } from 'react';
import { View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { NOTICES } from '@/data/mock';
import { useT } from '@/i18n';
import { startAutoRefresh, useAppStore } from '@/store/useAppStore';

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
        backgroundColor: focused ? Colors.primarySoft : 'transparent',
      }}>
      <Ionicons name={focused ? active : inactive} color={color as string} size={size - 3} />
    </View>
  );
  return TabIcon;
};

export default function TabLayout() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const readIds = useAppStore((s) => s.readNoticeIds);
  const unread = NOTICES.filter((n) => !readIds.includes(n.id)).length;
  const isCitizen = useAppStore((s) => s.session?.role === 'citizen');
  useEffect(() => (isCitizen ? startAutoRefresh() : undefined), [isCitizen]);

  if (!isCitizen) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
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
      <Tabs.Screen name="index" options={{ title: t('tabHome'), tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="services" options={{ title: t('tabServices'), tabBarIcon: icon('grid', 'grid-outline') }} />
      <Tabs.Screen
        name="requests"
        options={{ title: t('tabRequests'), tabBarIcon: icon('document-text', 'document-text-outline') }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t('tabNotices'),
          tabBarIcon: icon('notifications', 'notifications-outline'),
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: Colors.red, fontSize: 10 },
        }}
      />
      <Tabs.Screen name="profile" options={{ title: t('tabProfile'), tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}
