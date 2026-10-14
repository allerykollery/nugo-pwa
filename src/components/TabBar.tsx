import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fontFamily, palette } from '@/constants/design';

type NugoTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const items = [
  { name: 'index', label: '홈', icon: 'home-outline', activeIcon: 'home' },
  { name: 'visits', label: '방문 기록', icon: 'reader-outline', activeIcon: 'reader' },
  { name: 'settings', label: '설정', icon: 'options-outline', activeIcon: 'options' },
] as const;

export function NugoTabBar({ state, navigation }: NugoTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.row}>
        {items.map((item) => {
          const routeIndex = state.routes.findIndex((route) => route.name === item.name);
          const route = state.routes[routeIndex];
          const currentRoute = state.routes[state.index];
          const focused =
            state.index === routeIndex ||
            (item.name === 'visits' && currentRoute?.name.startsWith('visit'));
          if (!route) return null;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
              key={item.name}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              style={[styles.item, focused && styles.itemActive]}>
              <Ionicons
                color={focused ? palette.key : '#A7AEC0'}
                name={focused ? item.activeIcon : item.icon}
                size={19}
              />
              <Text style={[styles.label, focused && styles.labelActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: '#EEF0F5',
    alignItems: 'center',
  },
  row: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  item: {
    minWidth: 92,
    minHeight: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  itemActive: { backgroundColor: palette.keySoft },
  label: { color: '#A7AEC0', fontFamily, fontSize: 11, fontWeight: '600' },
  labelActive: { color: palette.key, fontWeight: '700' },
});
