import { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { emojiFont, palette } from '@/constants/design';
import { formatVisitTime, visitTypeLabels } from '@/lib/visits';
import type { Visit } from '@/types/domain';

export function MediaViewer({
  visit,
  onClose,
}: {
  visit: Visit | null;
  onClose: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  if (!visit) return null;

  const isVideo = visit.media.type === 'video';
  const handleClose = () => {
    setPlaying(false);
    onClose();
  };
  const handleClosePress = (event: GestureResponderEvent) => {
    event.preventDefault();
    event.stopPropagation();
    handleClose();
  };

  return (
    <Modal animationType="fade" onRequestClose={handleClose} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>{isVideo ? 'VIDEO RECORD' : 'DOOR CAMERA'}</Text>
              <Text style={styles.title}>
                {visitTypeLabels[visit.type]} {isVideo ? '영상' : '사진'}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="미디어 닫기"
              accessibilityRole="button"
              hitSlop={10}
              onPress={handleClosePress}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}>
              <LineIcon color={palette.key} name="close" size={20} />
            </Pressable>
          </View>

          <View style={styles.frame}>
            {visit.media.uri && !isVideo ? (
              <Image resizeMode="cover" source={{ uri: visit.media.uri }} style={styles.actualMedia} />
            ) : (
              <MockDoorCameraFrame isVideo={isVideo} playing={playing} />
            )}
            <View style={styles.cameraMeta}>
              <View style={styles.cameraName}>
                <View style={[styles.dot, isVideo && styles.recordDot]} />
                <Text style={styles.cameraText}>NUGO DOOR 01</Text>
              </View>
              <Text style={styles.cameraText}>{formatVisitTime(visit.media.capturedAt, true)}</Text>
            </View>
            {isVideo ? (
              <Pressable
                accessibilityLabel={playing ? '영상 일시정지' : '영상 재생'}
                onPress={() => setPlaying((value) => !value)}
                style={styles.play}>
                <Text style={styles.playEmoji}>{playing ? '⏸' : '▶'}</Text>
              </Pressable>
            ) : null}
          </View>

          {isVideo ? (
            <View style={styles.timelineRow}>
              <Text style={styles.timelineText}>{playing ? '00:07' : '00:00'}</Text>
              <View style={styles.timeline}>
                <View style={[styles.timelineProgress, playing && styles.timelineProgressPlaying]} />
              </View>
              <Text style={styles.timelineText}>
                00:{String(visit.media.durationSeconds ?? 18).padStart(2, '0')}
              </Text>
            </View>
          ) : null}

          <View style={styles.caption}>
            <Text style={styles.captionEmoji}>{isVideo ? '🎬' : '📸'}</Text>
            <Text style={styles.captionText}>
              {visit.media.uri
                ? '현관 장치가 기록한 원본 미디어입니다.'
                : `프로토타입용 mock ${isVideo ? '영상' : '캡처'}입니다. 장치 연결 후 원본으로 교체됩니다.`}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function MockDoorCameraFrame({ isVideo, playing }: { isVideo: boolean; playing: boolean }) {
  return (
    <View style={[styles.mockFrame, isVideo && styles.mockFrameAlert]}>
      <View style={styles.doorLineLeft} />
      <View style={styles.doorLineRight} />
      <View style={styles.person}>
        <View style={styles.personHead} />
        <View style={styles.personBody} />
      </View>
      <View style={styles.floorLine} />
      <View style={styles.mockLabel}>
        <Text style={styles.mockLabelText}>
          {isVideo && playing ? 'MOCK 재생 중' : isVideo ? 'MOCK 영상' : 'MOCK 캡처'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12, 18, 36, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 620,
    borderRadius: 28,
    backgroundColor: palette.surface,
    padding: 18,
    gap: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { color: palette.key, fontSize: 10, fontWeight: '700', letterSpacing: 1.5 },
  title: { color: palette.ink, fontSize: 21, fontWeight: '800', marginTop: 3 },
  close: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.background,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  closePressed: { backgroundColor: palette.greenSoft },
  frame: {
    height: 360,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#151B2D',
    position: 'relative',
  },
  actualMedia: { width: '100%', height: '100%' },
  mockFrame: { flex: 1, backgroundColor: '#68738F', position: 'relative', overflow: 'hidden' },
  mockFrameAlert: { backgroundColor: '#343C55' },
  doorLineLeft: {
    position: 'absolute',
    left: '12%',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  doorLineRight: {
    position: 'absolute',
    right: '12%',
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  floorLine: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    bottom: '15%',
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  person: { position: 'absolute', left: '40%', top: '21%', alignItems: 'center' },
  personHead: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#222A42' },
  personBody: { width: 105, height: 150, borderTopLeftRadius: 48, borderTopRightRadius: 48, backgroundColor: '#222A42', marginTop: 8 },
  mockLabel: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: 'rgba(16, 22, 40, 0.72)',
    borderRadius: 10,
  },
  mockLabelText: { color: palette.surface, fontSize: 10, fontWeight: '800' },
  cameraMeta: {
    position: 'absolute',
    left: 13,
    right: 13,
    top: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cameraName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#A9C5FF' },
  recordDot: { backgroundColor: '#FF6774' },
  cameraText: { color: palette.surface, fontSize: 9, fontWeight: '800' },
  play: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -28,
    marginTop: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(39,54,95,0.84)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  timeline: { flex: 1, height: 4, borderRadius: 2, backgroundColor: palette.line, overflow: 'hidden' },
  timelineProgress: { width: '4%', height: '100%', backgroundColor: palette.green },
  timelineProgressPlaying: { width: '40%' },
  timelineText: { color: palette.muted, fontSize: 10, fontVariant: ['tabular-nums'] },
  caption: {
    flexDirection: 'row',
    gap: 9,
    borderRadius: 14,
    padding: 13,
    backgroundColor: palette.blueSoft,
  },
  captionEmoji: { fontFamily: emojiFont, fontSize: 16, backgroundColor: 'transparent' },
  captionText: { flex: 1, color: palette.muted, fontSize: 12, lineHeight: 18 },
  playEmoji: { color: palette.surface, fontSize: 22, fontFamily: emojiFont, backgroundColor: 'transparent' },
});
