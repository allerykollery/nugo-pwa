import { router } from 'expo-router';
import { useEffect, useState } from 'react';
// @ts-expect-error Expo web bundles react-dom without a separate types package.
import { createPortal } from 'react-dom';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { PREPARING_COPY } from '@/lib/visitNotifications';
import { useAppState } from '@/state/AppState';

export function EventBanner() {
  const { banner, dismissBanner, openDelivery, resolveBannerClick, preparingMessage } = useAppState();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!banner || preparingMessage || busy) return;
    const hide = setTimeout(() => dismissBanner(banner.id), 5000);
    return () => clearTimeout(hide);
  }, [banner, busy, dismissBanner, preparingMessage]);

  if (!mounted || typeof document === 'undefined') return null;
  if (!banner && !preparingMessage) return null;

  const onPressCard = async () => {
    if (!banner || busy) return;
    setBusy(true);
    try {
      const result = await resolveBannerClick(banner);
      if (result.action === 'live') router.push('/monitor');
      else if (result.action === 'visit') {
        router.push({ pathname: '/visit/[id]', params: { id: result.visitId } });
      } else if (result.action === 'delivery') openDelivery(result.eventId);
    } finally {
      setBusy(false);
      dismissBanner(banner.id);
    }
  };

  const card = preparingMessage ? (
    <View accessibilityLiveRegion="polite" style={styles.card}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Image source={require('../../assets/images/nugo-logo.png')} style={styles.logo} />
          <Text style={styles.appName}>누고</Text>
        </View>
        <Text style={styles.now}>지금</Text>
      </View>
      <Text style={styles.title}>{PREPARING_COPY}</Text>
      <Text style={styles.body}>저장이 끝나면 방문 기록을 열어드릴게요.</Text>
    </View>
  ) : banner ? (
    <Pressable
      accessibilityLabel={banner.title}
      accessibilityRole="button"
      onPress={() => void onPressCard()}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Image source={require('../../assets/images/nugo-logo.png')} style={styles.logo} />
          <Text style={styles.appName}>누고</Text>
        </View>
        <Text style={styles.now}>지금</Text>
      </View>
      <Text style={styles.title}>{banner.title}</Text>
      <Text style={styles.body}>{banner.body}</Text>
    </Pressable>
  ) : null;

  if (!card) return null;

  return createPortal(
    <div
      id="nugo-event-banner"
      style={{
        position: 'fixed',
        top: 12,
        left: 16,
        right: 16,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 2147483000,
        animation: 'nugo-banner-in 320ms ease-out',
      }}>
      <style>{`
        @keyframes nugo-banner-in {
          from { transform: translateY(-120px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      {card}
    </div>,
    document.body,
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 430,
    backgroundColor: palette.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
    boxShadow: '0 12px 28px rgba(28, 35, 51, 0.14)',
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 18, height: 18 },
  appName: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  now: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  title: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '800', marginTop: 4 },
  body: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500', lineHeight: 19 },
  pressed: { opacity: 0.86 },
});
