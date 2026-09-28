import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Eyebrow, Screen, SegmentedHomeToggle, Title, VisitCard } from '@/components/ui';
import { palette } from '@/constants/design';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function HomeScreen() {
  const { user, visits, setIsHome } = useAppState();
  const recentVisits = sortVisits(visits).slice(0, 3);

  return (
    <Screen>
      <View style={styles.brandRow}>
        <View>
          <Eyebrow>NUGO · AI DOOR</Eyebrow>
          <Text style={styles.greeting}>{user.name}님, 안녕하세요</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1)}</Text>
        </View>
      </View>

      <Card style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.radar}>
            <Ionicons name="radio" size={25} color={palette.green} />
          </View>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>정상 작동 중</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>현관 앞을 안전하게{'\n'}지켜보고 있어요</Text>
        <Text style={styles.heroDescription}>방문자가 감지되면 NUGO가 먼저 목적을 확인합니다.</Text>
        <SegmentedHomeToggle isHome={user.isHome} onChange={setIsHome} />
      </Card>

      <View style={styles.sectionHeader}>
        <Title detail={`${visits.length}건`}>최근 방문</Title>
        <Link href="/visits" asChild>
          <Pressable><Text style={styles.more}>전체 보기</Text></Pressable>
        </Link>
      </View>
      <Card style={styles.visitList}>
        {recentVisits.map((visit) => <VisitCard visit={visit} key={visit.id} />)}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: palette.ink, fontSize: 23, fontWeight: '800', marginTop: 5, letterSpacing: -0.5 },
  avatar: { width: 43, height: 43, borderRadius: 15, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: palette.ink, fontSize: 16, fontWeight: '900' },
  hero: { backgroundColor: palette.ink, borderColor: palette.ink, padding: 23, gap: 17 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  radar: { width: 48, height: 48, borderRadius: 16, backgroundColor: palette.lime, alignItems: 'center', justifyContent: 'center' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#2C3832', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: palette.lime },
  liveText: { color: '#DCE6E0', fontSize: 11, fontWeight: '700' },
  heroTitle: { color: palette.surface, fontSize: 26, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  heroDescription: { color: '#B6C0BA', fontSize: 13, lineHeight: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5 },
  more: { color: palette.green, fontSize: 13, fontWeight: '800' },
  visitList: { paddingVertical: 0 },
});
