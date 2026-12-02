import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { openDoorPlayback, type DoorPhase } from '@/services/doorPlayback';

const phaseLabel: Record<DoorPhase, string> = {
  connecting: '연결 중',
  playing: '재생 중',
  unavailable: '연결할 수 없음',
};

export function DoorStream({ large = false }: { large?: boolean }) {
  const [node, setNode] = useState<HTMLVideoElement | null>(null);
  const [phase, setPhase] = useState<DoorPhase>('connecting');

  useEffect(() => {
    if (!node) return;
    const controller = new AbortController();
    openDoorPlayback(node, controller.signal)
      .then(() => {
        if (!controller.signal.aborted) setPhase('playing');
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhase('unavailable');
      });
    return () => controller.abort();
  }, [node]);

  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge]}>
        <video
          autoPlay
          muted
          playsInline
          ref={setNode}
          style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#151B2D' }}
        />
      </View>
      <Text style={styles.status}>{phaseLabel[phase]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { height: 180, borderRadius: 18, overflow: 'hidden', backgroundColor: '#151B2D' },
  frameLarge: { height: 420, borderRadius: 24 },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
});
