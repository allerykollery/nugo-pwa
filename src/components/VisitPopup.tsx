import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { StatusBadge } from '@/components/ui';
import { emojiFont, fontFamily, palette } from '@/constants/design';
import { formatVisitTime, historyBadge, mediaLabel, presenceCopy, visitEmoji, visitTitles } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export function VisitPopup() {
  const { visits, openedEntry, closeVisit } = useAppState();
  const { height } = useWindowDimensions();
  const visit =
    openedEntry?.collection === 'visits' ? visits.find((item) => item.id === openedEntry.id) : undefined;
  if (!visit) return null;

  const badge = historyBadge(visit);
  const isVideo = visit.media.type === 'video';

  return (
    <Modal animationType="fade" onRequestClose={closeVisit} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="닫기" accessibilityRole="button" hitSlop={8} onPress={closeVisit} style={styles.close}>
              <LineIcon color={palette.key} name="close" size={20} />
            </Pressable>
            <View style={styles.headerText}>
              <Text style={styles.title}>{visitTitles[visit.type]}</Text>
              <Text style={styles.time}>{formatVisitTime(visit.createdAt, true)}</Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: Math.min(height * 0.68, 560) }}>
            <View style={styles.media}>
              <Text style={styles.mediaEmoji}>{isVideo ? '🎬' : visitEmoji[visit.type]}</Text>
              <Text style={styles.mediaTitle}>{isVideo ? '현관 영상' : '현관 사진'}</Text>
              <Text style={styles.mediaMeta}>{mediaLabel(visit)}</Text>
            </View>

            <View style={styles.facts}>
              <StatusBadge label={badge.label} tone={badge.tone} />
              {typeof visit.userWasHome === 'boolean' ? (
                <View style={styles.presence}>
                  <Text style={styles.presenceEmoji}>{visit.userWasHome ? '🏠' : '🚶'}</Text>
                  <Text style={styles.presenceText}>{presenceCopy(visit.userWasHome)}</Text>
                </View>
              ) : null}
            </View>

            <Field label="방문자가 말한 내용" value={`“${visit.visitorTranscript}”`} />
            <Field label="AI가 방문자에게 한 말" value={`“${visit.aiResponse}”`} />
            <Field label="처리 결과" value={visit.summary} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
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
  media: {
    borderRadius: 22,
    backgroundColor: palette.soft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 4,
  },
  mediaEmoji: { fontFamily: emojiFont, fontSize: 36, backgroundColor: 'transparent' },
  mediaTitle: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '700' },
  mediaMeta: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  facts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  presence: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  presenceEmoji: { fontFamily: emojiFont, fontSize: 14, backgroundColor: 'transparent' },
  presenceText: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  field: { gap: 5, paddingTop: 12, borderTopWidth: 1, borderTopColor: palette.line },
  fieldLabel: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  fieldValue: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '500', lineHeight: 23 },
});
