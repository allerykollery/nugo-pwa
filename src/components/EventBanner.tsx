import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { PREPARING_COPY } from '@/lib/visitNotifications';
import { useAppState } from '@/state/AppState';

export function EventBanner() {
  const { banner, dismissBanner, openDelivery, resolveBannerClick, preparingMessage } = useAppState();
  const [busy, setBusy] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));
  const bannerKey = preparingMessage ? 'preparing' : banner?.id;

  useEffect(() => {
    if (!banner || preparingMessage || busy) return;
    const hide = setTimeout(() => dismissBanner(banner.id), 5000);
    return () => clearTimeout(hide);
  }, [banner, busy, dismissBanner, preparingMessage]);

  useEffect(() => {
    if (!bannerKey) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [bannerKey, progress]);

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

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-28, 0],
              }),
            },
          ],
        },
      ]}>
      {card}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    zIndex: 40,
  },
  card: {
    width: '100%',
    maxWidth: '100%',
    alignSelf: 'stretch',
    backgroundColor: palette.surface,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
    boxShadow: '0 12px 28px rgba(28, 35, 51, 0.14)',
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  logo: { width: 18, height: 18 },
  appName: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  now: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  title: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '800', marginTop: 4, width: '100%' },
  body: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500', lineHeight: 19, width: '100%' },
  pressed: { opacity: 0.86 },
});
