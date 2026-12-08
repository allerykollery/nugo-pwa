import { Tabs } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AuthGate } from '@/components/AuthGate';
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
      <PhoneStage>
        <AuthGate>
          <Tabs
            screenOptions={{
              headerShown: false,
              sceneStyle: { flex: 1, minHeight: 0, backgroundColor: palette.background },
            }}
            tabBar={(props) => <NugoTabBar {...props} />}>
            <Tabs.Screen name="index" options={{ title: '홈' }} />
            <Tabs.Screen name="visits" options={{ title: '방문 기록' }} />
            <Tabs.Screen name="schedule" options={{ title: '방문 일정' }} />
            <Tabs.Screen name="settings" options={{ title: '설정' }} />
            <Tabs.Screen name="monitor" options={{ href: null }} />
            <Tabs.Screen name="report" options={{ href: null }} />
            <Tabs.Screen name="visit/[id]" options={{ href: null }} />
            <Tabs.Screen name="notify-demo" options={{ href: null }} />
          </Tabs>
          <EventBanner />
          <VisitPopup />
          <DeliveryPopup />
          <GalleryToast />
        </AuthGate>
      </PhoneStage>
    </AppStateProvider>
  );
}

function PhoneStage({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const desktop = Platform.OS === 'web' && width >= 768;
  return (
    <View style={styles.canvas}>
      <View nativeID="nugo-phone" style={[styles.phone, desktop ? { width: 390, height: Math.min(844, height) } : null]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    minHeight: 0,
    backgroundColor: palette.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phone: {
    position: 'relative',
    width: '100%',
    height: '100%',
    maxHeight: '100%',
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: palette.background,
  },
});
