import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { palette } from '@/constants/design';
import { AppStateProvider } from '@/state/AppState';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(() => undefined);
    }
  }, []);

  return (
    <AppStateProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.green,
          tabBarInactiveTintColor: '#8A958F',
          tabBarStyle: {
            height: 76,
            paddingTop: 8,
            paddingBottom: 12,
            borderTopColor: palette.line,
            backgroundColor: palette.surface,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: '홈',
            tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="visits"
          options={{
            title: '방문 기록',
            tabBarIcon: ({ color, size }) => <Ionicons name="time" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: '설정',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings" color={color} size={size} />,
          }}
        />
        <Tabs.Screen
          name="developer"
          options={{
            title: '테스트',
            tabBarIcon: ({ color, size }) => <Ionicons name="flask" color={color} size={size} />,
          }}
        />
        <Tabs.Screen name="visit/[id]" options={{ href: null }} />
      </Tabs>
    </AppStateProvider>
  );
}
