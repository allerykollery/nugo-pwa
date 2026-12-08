import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { aspectRatioValue, type VideoAspect } from '@/lib/videoAspect';

export function DoorStream({
  large = false,
  previewAspect = '16:9',
  lockAspect,
  hideStatus = false,
}: {
  allowAudio?: boolean;
  large?: boolean;
  testPattern?: boolean;
  previewAspect?: VideoAspect;
  lockAspect?: VideoAspect;
  hideStatus?: boolean;
  showFullscreen?: boolean;
  onPreviewAspectChange?: (aspect: VideoAspect) => void;
}) {
  const frameAspect = aspectRatioValue(lockAspect ?? previewAspect);
  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge, { aspectRatio: frameAspect }]} />
      {hideStatus ? null : <Text style={styles.status}>연결할 수 없음</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: { width: '100%', borderRadius: 18, backgroundColor: '#000000' },
  frameLarge: { borderRadius: 18 },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
});
