import { StyleSheet, Text, View } from 'react-native';

import { Card, Eyebrow, Screen, Title, VisitCard } from '@/components/ui';
import { palette } from '@/constants/design';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function VisitsScreen() {
  const { visits } = useAppState();

  return (
    <Screen>
      <Eyebrow>VISIT HISTORY</Eyebrow>
      <Title detail={`${visits.length}건`}>방문 기록</Title>
      <Text style={styles.description}>NUGO가 응대한 모든 현관 방문을 확인하세요.</Text>
      <Card style={styles.list}>
        {sortVisits(visits).map((visit) => <VisitCard key={visit.id} visit={visit} />)}
        {!visits.length ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>아직 방문 기록이 없어요</Text>
            <Text style={styles.emptyText}>개발자 테스트에서 첫 방문을 만들어보세요.</Text>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  description: { color: palette.muted, fontSize: 14, lineHeight: 21, marginTop: -10 },
  list: { paddingVertical: 0 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { color: palette.ink, fontWeight: '800', fontSize: 16 },
  emptyText: { color: palette.muted, fontSize: 13 },
});
