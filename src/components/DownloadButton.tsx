import { Pressable, StyleSheet } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { palette } from '@/constants/design';

export function DownloadButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel="다운로드"
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.download, pressed && styles.pressed]}>
      <LineIcon color={palette.key} name="download" size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  download: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    boxShadow: '0 6px 14px rgba(28, 35, 51, 0.12)',
  },
  pressed: { opacity: 0.72 },
});
