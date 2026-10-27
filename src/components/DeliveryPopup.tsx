import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { StoragePhoto } from '@/components/StoragePhoto';
import { fontFamily, palette } from '@/constants/design';
import { formatVisitTime } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export function DeliveryPopup() {
  const { deliveryEvents, openedEntry, closeVisit } = useAppState();
  const { height } = useWindowDimensions();
  const event =
    openedEntry?.collection === 'delivery_events'
      ? deliveryEvents.find((item) => item.eventId === openedEntry.id)
      : null;

  if (!event) return null;

  return (
    <Modal animationType="fade" onRequestClose={closeVisit} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="닫기" accessibilityRole="button" hitSlop={8} onPress={closeVisit} style={styles.close}>
              <LineIcon color={palette.key} name="close" size={20} />
            </Pressable>
            <View style={styles.headerText}>
              <Text style={styles.title}>택배</Text>
              <Text style={styles.time}>{formatVisitTime(event.startedAt, true)}</Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: Math.min(height * 0.68, 560) }}>
            <StoragePhoto
              accessibilityLabel="문 앞 사진"
              fallbackEmoji="📦"
              key={`${event.eventId}:${event.afterPhotoGsUrl ?? 'pending'}`}
              source={event.afterPhotoGsUrl}
              waitingForUpload={!event.afterPhotoGsUrl}
            />
            <Text style={styles.notice}>문 앞에 새로운 물체 후보가 감지됐어요.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 28, 46, 0.46)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: palette.surface,
    borderRadius: 28,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 2 },
  title: { color: palette.ink, fontFamily, fontSize: 22, fontWeight: '800' },
  time: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  body: { paddingHorizontal: 18, paddingBottom: 22, gap: 14 },
  notice: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '500', lineHeight: 23 },
});
