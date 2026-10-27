import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { MediaViewer } from '@/components/MediaViewer';
import { Screen, StatusBadge } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { displayNugoReply, displayVisitorSpeech, quotedDisplay } from '@/lib/visitCopy';
import { formatVisitTime, historyBadge, mediaLabel, visitEmoji, visitTitles } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function VisitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useAppState();
  const [mediaOpen, setMediaOpen] = useState(false);
  const visit = visits.find((item) => item.id === id);

  if (!visit) {
    return (
      <Screen>
        <Pressable accessibilityLabel="뒤로 가기" onPress={() => router.back()} style={styles.back}>
          <LineIcon color={palette.key} name="close" size={18} />
        </Pressable>
        <Text style={styles.missing}>방문 기록을 찾을 수 없습니다.</Text>
      </Screen>
    );
  }

  const badge = historyBadge(visit);
  const isVideo = visit.media.type === 'video';
  const openMedia = () => {
    if (Platform.OS === 'web') (document.activeElement as HTMLElement | null)?.blur();
    setMediaOpen(true);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityLabel="뒤로 가기" onPress={() => router.back()} style={styles.back}>
          <LineIcon color={palette.key} name="close" size={18} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>{visitTitles[visit.type]}</Text>
          <Text style={styles.time}>{formatVisitTime(visit.createdAt, true)}</Text>
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={openMedia} style={({ pressed }) => [styles.media, pressed && styles.pressed]}>
        <Text style={styles.mediaEmoji}>{isVideo ? '🎬' : visitEmoji[visit.type]}</Text>
        <Text style={styles.mediaTitle}>{isVideo ? '영상 보기' : '사진 보기'}</Text>
        <Text style={styles.mediaMeta}>{mediaLabel(visit)}</Text>
      </Pressable>

      <View style={styles.panel}>
        <StatusBadge label={badge.label} tone={badge.tone} />
        <DetailField label="방문자가 말한 내용" value={quotedDisplay(displayVisitorSpeech(visit))} />
        <DetailField label="누고가 대응한 내용" value={quotedDisplay(displayNugoReply(visit))} />
      </View>
      <MediaViewer onClose={() => setMediaOpen(false)} visit={mediaOpen ? visit : null} />
    </Screen>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, gap: 2 },
  title: { color: palette.ink, fontFamily, fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  time: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  media: {
    height: 210,
    borderRadius: 24,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mediaEmoji: { fontSize: 34 },
  mediaTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  mediaMeta: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  panel: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 8,
    gap: 2,
  },
  field: { paddingVertical: 14, gap: 6, borderTopWidth: 1, borderTopColor: palette.line },
  fieldLabel: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  fieldValue: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '500', lineHeight: 23 },
  missing: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700', textAlign: 'center', marginTop: 40 },
  pressed: { opacity: 0.74 },
});
