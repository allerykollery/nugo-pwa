import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { speakerName } from '@/lib/speakers';
import type { LiveRole } from '@/services/liveSession';

export function TypingBubble({ role }: { role: LiveRole }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((current) => (current + 1) % 3), 320);
    return () => clearInterval(timer);
  }, []);

  return (
    <View
      accessibilityLabel="상대가 말하는 중"
      style={[styles.row, role === 'visitor' ? styles.left : styles.right]}>
      <View style={styles.stack}>
        <Text style={[styles.name, role === 'visitor' ? styles.nameLeft : styles.nameRight]}>{speakerName(role)}</Text>
        <View style={[styles.bubble, role === 'visitor' ? styles.visitor : styles.ours]}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={[styles.dot, tick === index ? styles.dotOn : styles.dotOff]} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', marginBottom: 8 },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  stack: { maxWidth: '84%', gap: 4 },
  name: { color: palette.muted, fontFamily, fontSize: 11, fontWeight: '600' },
  nameLeft: { textAlign: 'left' },
  nameRight: { textAlign: 'right' },
  bubble: {
    minHeight: 36,
    minWidth: 58,
    borderRadius: 16,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  visitor: { backgroundColor: '#DDE3F0' },
  ours: { backgroundColor: palette.keySoft },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotOn: { backgroundColor: palette.ink, opacity: 0.78 },
  dotOff: { backgroundColor: palette.ink, opacity: 0.22 },
});
