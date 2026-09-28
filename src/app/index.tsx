import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Screen, SegmentedHomeToggle, Title, VisitCard } from '@/components/ui';
import { palette } from '@/constants/design';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function HomeScreen() {
  const { user, visits, setIsHome } = useAppState();
  const recentVisits = sortVisits(visits).slice(0, 3);

  return (
    <Screen>
      <View style={styles.brandRow}>
        <View style={styles.brand}>
          <Image
            accessibilityLabel="NUGO 로고"
            resizeMode="contain"
            source={require('../../assets/images/nugo-logo.png')}
            style={styles.logo}
          />
          <View>
            <Text style={styles.brandName}>NUGO</Text>
            <Text style={styles.brandDescription}>AI DOOR ASSISTANT</Text>
          </View>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.slice(0, 1)}</Text>
        </View>
      </View>

      <View>
        <Text style={styles.greeting}>{user.name}님, 안녕하세요</Text>
        <Text style={styles.greetingSub}>오늘도 NUGO가 현관을 지키고 있어요.</Text>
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
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 46, height: 46, borderRadius: 13, backgroundColor: palette.surface },
  brandName: { color: palette.green, fontSize: 19, fontWeight: '900', letterSpacing: 2.2 },
  brandDescription: { color: palette.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.05, marginTop: 2 },
  greeting: { color: palette.ink, fontSize: 25, fontWeight: '900', letterSpacing: -0.7 },
  greetingSub: { color: palette.muted, fontSize: 13, marginTop: 6 },
  avatar: { width: 43, height: 43, borderRadius: 15, backgroundColor: palette.greenSoft, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: palette.green, fontSize: 16, fontWeight: '900' },
  hero: { backgroundColor: palette.green, borderColor: palette.green, padding: 23, gap: 17 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  radar: { width: 48, height: 48, borderRadius: 16, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.11)', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 20 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#7DE0C2' },
  liveText: { color: '#E8ECF8', fontSize: 11, fontWeight: '700' },
  heroTitle: { color: palette.surface, fontSize: 26, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  heroDescription: { color: '#CBD2E6', fontSize: 13, lineHeight: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 5 },
  more: { color: palette.green, fontSize: 13, fontWeight: '800' },
  visitList: { paddingVertical: 0 },
});
