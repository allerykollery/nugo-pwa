import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { fontFamily, palette } from '@/constants/design';
import { isLocalPreviewHost } from '@/lib/liveAssistDemo';
import { openDoorPlayback, openTestPatternPlayback, type DoorPhase } from '@/services/doorPlayback';
import { useAppState } from '@/state/AppState';

const phaseLabel: Record<DoorPhase, string> = {
  connecting: '연결 중',
  playing: '재생 중',
  unavailable: '연결할 수 없음',
};

export function DoorStream({ allowAudio = false, large = false }: { allowAudio?: boolean; large?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { notifyDemoActive } = useAppState();
  const preview = notifyDemoActive || isLocalPreviewHost();
  const [phase, setPhase] = useState<DoorPhase>(preview ? 'playing' : 'connecting');
  const [hasAudio, setHasAudio] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    const controller = new AbortController();
    node.muted = true;
    if (preview) {
      openTestPatternPlayback(node, controller.signal);
      return () => controller.abort();
    }
    openDoorPlayback(node, controller.signal, { withAudio: allowAudio })
      .then((playback) => {
        if (!controller.signal.aborted) {
          setHasAudio(playback.hasAudio);
          setPhase('playing');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhase('unavailable');
      });
    return () => controller.abort();
  }, [allowAudio, preview]);

  const toggleSound = () => {
    const node = videoRef.current;
    if (!node || !hasAudio) return;
    const next = !soundOn;
    node.muted = !next;
    if (!next) {
      setSoundOn(false);
      return;
    }
    void node.play()
      .then(() => setSoundOn(true))
      .catch(() => {
        node.muted = true;
        setSoundOn(false);
      });
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge]}>
        <video
          autoPlay
          muted={!soundOn}
          playsInline
          ref={videoRef}
          style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#151B2D' }}
        />
      </View>
      <View style={styles.statusRow}>
        <Text style={styles.status}>{preview ? '테스트 영상' : phaseLabel[phase]}</Text>
        {allowAudio && !preview ? (
          <Pressable
            accessibilityLabel={soundOn ? '소리 끄기' : '소리 켜기'}
            accessibilityRole="button"
            disabled={phase !== 'playing' || !hasAudio}
            onPress={toggleSound}
            style={({ pressed }) => [styles.soundButton, (phase !== 'playing' || !hasAudio) && styles.soundButtonDisabled, pressed && styles.pressed]}>
            <LineIcon color={soundOn ? palette.surface : palette.key} name={soundOn ? 'speaker' : 'speakerOff'} size={18} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { height: 180, borderRadius: 18, overflow: 'hidden', backgroundColor: '#151B2D' },
  frameLarge: { height: 420, borderRadius: 24 },
  statusRow: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  soundButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.keySoft, alignItems: 'center', justifyContent: 'center' },
  soundButtonDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.72 },
});
