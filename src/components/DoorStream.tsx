import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';

export function DoorStream({ large = false }: { allowAudio?: boolean; large?: boolean }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge]} />
      <Text style={styles.status}>연결할 수 없음</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { height: 180, borderRadius: 18, backgroundColor: '#151B2D' },
  frameLarge: { height: 420, borderRadius: 24 },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
});
