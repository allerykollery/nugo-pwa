import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, PresenceToggle, RecentVisit, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function HomeScreen() {
  const { user, visits, setIsHome } = useAppState();
  const latestVisit = sortVisits(visits)[0];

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
          {!user.isHome ? (
            <Text style={styles.awayCopy}>누고가 대신 방문자를 대응하고 요약해 알려드릴게요.</Text>
          ) : null}
        </Card>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>최근 방문</Text>
        <Card style={styles.recentCard}>
          {latestVisit ? (
            <RecentVisit visit={latestVisit} />
          ) : (
            <Text style={styles.empty}>오늘은 아직 현관 방문이 없어요.</Text>
          )}
          <View style={styles.divider} />
          <Link href="/visits" asChild>
            <Pressable style={({ pressed }) => [styles.historyLink, pressed && styles.pressed]}>
              <Text style={styles.historyLinkText}>방문 기록 보기</Text>
              <Ionicons color={palette.key} name="chevron-forward" size={16} />
            </Pressable>
          </Link>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 2, paddingTop: 18, paddingBottom: 8 },
  logoPlate: {
    width: 92,
    height: 92,
    borderRadius: 28,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1C2333',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
  },
  logo: { width: 74, height: 74 },
  wordmark: {
    color: palette.key,
    fontFamily,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginTop: 8,
  },
  section: { gap: 10 },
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
  divider: { height: 1, backgroundColor: palette.line, marginTop: 8 },
  historyLink: {
    minHeight: 42,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  historyLinkText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});
