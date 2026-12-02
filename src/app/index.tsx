import { router, usePathname } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { DoorStream } from '@/components/DoorStream';
import { Card, PresenceToggle, RecentVisit, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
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

  return (
    <Screen>
      <View style={styles.brand}>
        <View style={styles.logoPlate}>
          <Image
            accessibilityLabel="NUGO 로고"
            resizeMode="contain"
            source={require('../../assets/images/nugo-logo.png')}
            style={styles.logo}
          />
        </View>
        <Text style={styles.wordmark}>NUGO</Text>
      </View>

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
            {path === '/' ? <DoorStream /> : <View style={styles.previewHold} />}
          </Card>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 2, paddingTop: 8, paddingBottom: 2 },
  logoPlate: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 10px 18px rgba(28, 35, 51, 0.05)',
  },
  logo: { width: 62, height: 62 },
  wordmark: {
    color: palette.key,
    fontFamily,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: 8,
  },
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
