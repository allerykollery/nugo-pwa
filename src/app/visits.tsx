import { StyleSheet, Text, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { HistoryDelivery, HistoryVisit, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { groupHistoryItems, mergeHistoryItems } from '@/lib/history';
import { useAppState } from '@/state/AppState';

export default function VisitsScreen() {
  const {
    visits,
    deliveryEvents,
    openVisit,
    openDelivery,
    visitsReady,
    deliveryReady,
    visitsError,
    deliveryError,
  } = useAppState();
  const groups = groupHistoryItems(mergeHistoryItems(visits, deliveryEvents));
  const ready = visitsReady && deliveryReady;
  const error = visitsError || deliveryError;
  const emptyTitle = !ready
    ? '방문 기록을 불러오는 중이에요'
    : error
      ? error
      : '아직 방문 기록이 없어요';
  const emptyText = !ready
    ? '잠시만 기다려 주세요.'
    : error
      ? '연결 상태를 확인한 뒤 다시 열어주세요.'
      : '현관에서 누군가가 감지되면 이곳에 정리됩니다.';

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>방문 기록</Text>
        <Text style={styles.description}>누고의 응대 내용과 결과를 확인하세요.</Text>
      </View>

      <View style={styles.notice}>
        <LineIcon color={palette.key} name="camera" size={18} />
        <Text style={styles.noticeText}>일반 방문은 사진 1장, 이상 상황은 영상으로 남겨요.</Text>
      </View>

      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <View style={styles.groupHeader}>
            <Text style={styles.groupTitle}>{group.label}</Text>
            <Text style={styles.groupCount}>{group.items.length}건</Text>
          </View>
          {group.items.map((item) =>
            item.kind === 'delivery' ? (
              <HistoryDelivery
                key={item.key}
                onPress={() => openDelivery(item.delivery.eventId)}
                startedAt={item.delivery.startedAt}
              />
            ) : (
              <HistoryVisit key={item.key} onPress={() => openVisit(item.visit.id)} visit={item.visit} />
            ),
          )}
        </View>
      ))}

      {!groups.length ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <LineIcon color={palette.key} name="door" size={28} />
          </View>
          <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          <Text style={styles.emptyText}>{emptyText}</Text>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 8, paddingTop: 12 },
  title: { color: palette.ink, fontFamily, fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
  description: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: palette.keySoft,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeText: { flex: 1, color: palette.key, fontFamily, fontSize: 12, fontWeight: '600', lineHeight: 18 },
  group: { gap: 10 },
  groupHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 },
  groupTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  groupCount: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 48 },
  emptyIcon: { marginBottom: 4 },
  emptyTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  emptyText: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
});
