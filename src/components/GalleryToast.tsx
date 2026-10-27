import { StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export function GalleryToast() {
  const { galleryToastVisible } = useAppState();
  if (!galleryToastVisible) return null;

  return (
    <View style={styles.wrap}>
      <View style={styles.toast}>
        <Text style={styles.text}>갤러리에 저장되었습니다</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 96,
    alignItems: 'center',
    zIndex: 400,
    pointerEvents: 'none',
  },
  toast: {
    backgroundColor: palette.key,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    boxShadow: '0 8px 18px rgba(28, 35, 51, 0.16)',
  },
  text: { color: palette.surface, fontFamily, fontSize: 12, fontWeight: '600' },
});
