import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { MediaViewer } from '@/components/MediaViewer';
import { Card, Eyebrow, Screen, Title, VisitCard } from '@/components/ui';
import { palette } from '@/constants/design';
import { sortVisits } from '@/lib/visits';
import { useAppState } from '@/state/AppState';
import type { Visit } from '@/types/domain';

export default function VisitsScreen() {
  const { visits } = useAppState();
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);
  const openMedia = (visit: Visit) => {
    if (Platform.OS === 'web') {
      (document.activeElement as HTMLElement | null)?.blur();
    }
    setSelectedVisit(visit);
  };

  return (
    <Screen>
      <Eyebrow>VISIT HISTORY</Eyebrow>
      <Title detail={`${visits.length}건`}>방문 기록</Title>
      <Text style={styles.description}>NUGO가 응대한 모든 현관 방문을 확인하세요.</Text>
      <View style={styles.guide}>
        <Text style={styles.guideText}>
          일반 방문은 사진으로, 이상 징후가 감지된 상황은 영상으로 기록됩니다.
        </Text>
      </View>
      <Card style={styles.list}>
        {sortVisits(visits).map((visit) => (
          <VisitCard key={visit.id} onOpenMedia={openMedia} visit={visit} />
        ))}
        {!visits.length ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>아직 방문 기록이 없어요</Text>
            <Text style={styles.emptyText}>개발자 테스트에서 첫 방문을 만들어보세요.</Text>
          </View>
        ) : null}
      </Card>
      <MediaViewer onClose={() => setSelectedVisit(null)} visit={selectedVisit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  description: { color: palette.muted, fontSize: 14, lineHeight: 21, marginTop: -10 },
  guide: { backgroundColor: palette.blueSoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  guideText: { color: palette.green, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  list: { paddingVertical: 0 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 6 },
  emptyTitle: { color: palette.ink, fontWeight: '800', fontSize: 16 },
  emptyText: { color: palette.muted, fontSize: 13 },
});
