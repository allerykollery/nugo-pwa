import { useEffect, useState } from 'react';
// @ts-expect-error Expo web bundles react-dom without a separate types package.
import { createPortal } from 'react-dom';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { emojiFont, fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export function EventBanner() {
  const { banner, dismissBanner, openVisit, openDelivery } = useAppState();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!banner) return;
    const hide = setTimeout(() => dismissBanner(banner.id), 5000);
    return () => clearTimeout(hide);
  }, [banner, dismissBanner]);

  if (!mounted || !banner || typeof document === 'undefined') return null;

  const card = (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        const isPreview = banner.id.startsWith('preview:') || banner.target.id === '__preview__';
        if (!isPreview) {
          if (banner.target.collection === 'delivery_events') openDelivery(banner.target.id);
          else openVisit(banner.target.id);
        }
        dismissBanner(banner.id);
      }}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Image source={require('../../assets/images/nugo-logo.png')} style={styles.logo} />
          <Text style={styles.appName}>누고</Text>
        </View>
        <Text style={styles.now}>지금</Text>
      </View>
      <Text style={styles.title}>
        <Text style={styles.emoji}>{banner.kind === 'delivery' ? '📦 ' : '📮 '}</Text>
        {banner.title}
      </Text>
      <Text style={styles.body}>{banner.body}</Text>
    </Pressable>
  );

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
  emoji: { fontFamily: emojiFont },
  body: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500', lineHeight: 19 },
  pressed: { opacity: 0.86 },
});
