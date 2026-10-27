import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { emojiFont, fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export function EventBanner() {
  const { banner, dismissBanner, openVisit, openDelivery } = useAppState();
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(-140));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!banner) return;
    translateY.setValue(-140);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, { duration: 280, toValue: 0, useNativeDriver: false }),
      Animated.timing(opacity, { duration: 220, toValue: 1, useNativeDriver: false }),
    ]).start();

    const hide = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, { duration: 240, toValue: -140, useNativeDriver: false }),
        Animated.timing(opacity, { duration: 240, toValue: 0, useNativeDriver: false }),
      ]).start(({ finished }) => {
        if (finished) dismissBanner(banner.id);
      });
    }, 4200);

    return () => clearTimeout(hide);
  }, [banner, dismissBanner, opacity, translateY]);

  if (!banner) return null;

  return (
    <Animated.View pointerEvents="box-none" style={[styles.wrap, { paddingTop: Math.max(insets.top, 12), opacity, transform: [{ translateY }] }]}>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          if (banner.target.collection === 'delivery_events') openDelivery(banner.target.id);
          else openVisit(banner.target.id);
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    zIndex: 200,
  },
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
