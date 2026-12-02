import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { DeliveryPopup } from '@/components/DeliveryPopup';
import { EventBanner } from '@/components/EventBanner';
import { GalleryToast } from '@/components/GalleryToast';
import { NugoTabBar } from '@/components/TabBar';
import { VisitPopup } from '@/components/VisitPopup';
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
      <View style={styles.root}>
        <Tabs
          screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: palette.background } }}
          tabBar={(props) => <NugoTabBar {...props} />}>
          <Tabs.Screen name="index" options={{ title: '홈' }} />
          <Tabs.Screen name="visits" options={{ title: '방문 기록' }} />
          <Tabs.Screen name="schedule" options={{ title: '방문 일정' }} />
          <Tabs.Screen name="settings" options={{ title: '설정' }} />
          <Tabs.Screen name="monitor" options={{ href: null }} />
          <Tabs.Screen name="visit/[id]" options={{ href: null }} />
        </Tabs>
        <EventBanner />
      </View>
      <VisitPopup />
      <DeliveryPopup />
      <GalleryToast />
    </AppStateProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
