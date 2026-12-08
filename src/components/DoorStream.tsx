import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { aspectRatioValue, type VideoAspect } from '@/lib/videoAspect';

export function DoorStream({
  large = false,
  previewAspect = '16:9',
}: {
  allowAudio?: boolean;
  large?: boolean;
  testPattern?: boolean;
  previewAspect?: VideoAspect;
  showFullscreen?: boolean;
  onPreviewAspectChange?: (aspect: VideoAspect) => void;
}) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge, { aspectRatio: aspectRatioValue(previewAspect) }]} />
      <Text style={styles.status}>연결할 수 없음</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { width: '100%', borderRadius: 18, backgroundColor: '#151B2D' },
  frameLarge: { borderRadius: 18 },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
});
