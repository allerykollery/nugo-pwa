import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { DoorStream } from '@/components/DoorStream';
import { Card, PresenceToggle, RecentVisit, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { isLocalPreviewHost } from '@/lib/liveAssistDemo';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function HomeScreen() {
  const path = usePathname();
  const { user, visits, setIsHome, openVisit, visitsReady, visitsError, settingsError } = useAppState();
  const latestVisit = sortVisits(visits)[0];
  const recentMessage = latestVisit
    ? null
    : !visitsReady
      ? '방문 기록을 불러오는 중이에요.'
      : visitsError
        ? visitsError
        : '오늘은 아직 현관 방문이 없어요.';
  const [cardScale] = useState(() => new Animated.Value(1));
  const openingReport = useRef(false);

  useEffect(() => {
    if (path === '/') openingReport.current = false;
  }, [path]);

  const shrinkCard = () => {
    Animated.timing(cardScale, {
      toValue: 0.96,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const springCard = () => {
    Animated.spring(cardScale, {
      toValue: 1,
      damping: 12,
      stiffness: 280,
      mass: 0.6,
      useNativeDriver: true,
    }).start();
  };

  const openReport = () => {
    if (openingReport.current) return;
    openingReport.current = true;
    springCard();
    router.push({ pathname: '/report', params: { from: 'home', instance: String(Date.now()) } });
  };

  return (
    <Screen>
      <View style={styles.brand}>
        <Image
          accessibilityLabel="NUGO 로고"
          resizeMode="contain"
          source={require('../../assets/images/nugo-symbol.png')}
          style={styles.logo}
        />
      </View>

      <Animated.View style={{ transform: [{ scale: cardScale }] }}>
      <Pressable
        accessibilityHint="11월 월간 리포트를 엽니다"
        accessibilityRole="button"
        onPress={openReport}
        onPressIn={shrinkCard}
        onPressOut={springCard}
        style={styles.reportCard}>
        <View style={styles.reportCopy}>
          <Text style={styles.reportEyebrow}>11월 월간 리포트</Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.reportTitle}>우리 집 현관 이야기</Text>
          <Text style={styles.reportLink}>리포트 열기 ›</Text>
        </View>
        <Image
          accessibilityElementsHidden
          resizeMode="contain"
          source={require('../../assets/images/report/door.png')}
          style={styles.reportDoor}
        />
      </Pressable>
      </Animated.View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>현재 상태</Text>
        <Card style={styles.statusCard}>
          <PresenceToggle isHome={user.isHome} onChange={setIsHome} />
          <Text style={styles.awayCopy}>
            {user.isHome
              ? '방문자가 오면 누고가 바로 알려드릴게요.'
              : '누고가 대신 방문자를 대응하고 요약해 알려드릴게요.'}
          </Text>
          {settingsError ? <Text style={styles.awayCopy}>{settingsError}</Text> : null}
        </Card>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>최근 방문</Text>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            onPress={() => router.push('/visits')}
            style={({ pressed }) => [styles.viewAllLink, pressed && styles.pressed]}>
            <Text style={styles.viewAllText}>전체 보기 ›</Text>
          </Pressable>
        </View>
        <Card style={styles.recentCard}>
          {latestVisit ? (
            <RecentVisit onPress={() => openVisit(latestVisit.id)} visit={latestVisit} />
          ) : (
            <Text style={styles.empty}>{recentMessage}</Text>
          )}
        </Card>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>실시간 모니터링</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/monitor')} style={({ pressed }) => [pressed && styles.pressed]}>
          <Card style={styles.recentCard}>
            {path === '/' ? <DoorStream testPattern={isLocalPreviewHost()} /> : <View style={styles.previewHold} />}
          </Card>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', paddingTop: 2 },
  logo: { width: 86, height: 86 },
  reportCard: {
    minHeight: 112,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#472071',
    paddingHorizontal: 18,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reportCopy: { flex: 1, zIndex: 1 },
  reportEyebrow: { color: '#D8F7C2', fontFamily, fontSize: 12, fontWeight: '700' },
  reportTitle: { color: '#FFFFFF', fontFamily, fontSize: 18, fontWeight: '800', marginTop: 6 },
  reportLink: { color: '#E8DEF2', fontFamily, fontSize: 12, fontWeight: '600', marginTop: 11 },
  reportDoor: { width: 94, height: 100, marginRight: -2, marginVertical: -8 },
  section: { gap: 10 },
  sectionHeader: {
    minHeight: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { color: palette.ink, fontFamily, fontSize: 18, fontWeight: '700', paddingHorizontal: 4 },
  statusCard: { gap: 14 },
  awayCopy: {
    color: palette.muted,
    fontFamily,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 20,
    paddingHorizontal: 6,
  },
  recentCard: { gap: 8 },
  empty: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', paddingVertical: 12 },
  viewAllLink: { minHeight: 24, justifyContent: 'center', paddingHorizontal: 4 },
  viewAllText: { color: palette.key, fontFamily, fontSize: 13, fontWeight: '600' },
  previewHold: { height: 180, borderRadius: 18, backgroundColor: '#151B2D' },
  pressed: { opacity: 0.7 },
});
