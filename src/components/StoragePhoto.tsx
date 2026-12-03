import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { DownloadButton } from '@/components/DownloadButton';
import { emojiFont, fontFamily, palette } from '@/constants/design';
import { classifyStorageError, loadStoragePhotoBlob } from '@/services/deliveryEvents';
import { useAppState } from '@/state/AppState';

type PhotoPhase = 'loading' | 'missing' | 'permission' | 'error' | 'ready';

export function StoragePhoto({
  source,
  waitingForUpload = false,
  accessibilityLabel,
  fallbackEmoji,
}: {
  source: string | null;
  waitingForUpload?: boolean;
  accessibilityLabel: string;
  fallbackEmoji: string;
}) {
  const { flashGalleryToast } = useAppState();
  const [result, setResult] = useState<{
    source: string;
    photoUrl: string | null;
    phase: PhotoPhase;
  } | null>(null);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    loadStoragePhotoBlob(source)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ source, photoUrl: objectUrl, phase: 'ready' });
      })
      .catch((error) => {
        if (!cancelled) {
          setResult({ source, photoUrl: null, phase: classifyStorageError(error) });
        }
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  const current = source && result?.source === source ? result : null;
  const photoUrl = current?.photoUrl ?? null;
  const phase: PhotoPhase = !source
    ? waitingForUpload
      ? 'loading'
      : 'missing'
    : current?.phase ?? 'loading';

  const statusText =
    phase === 'permission'
      ? '사진을 볼 권한이 없어요'
      : phase === 'missing'
        ? '사진이 없어요'
        : phase === 'error'
          ? '사진을 불러올 수 없어요'
          : '사진을 불러오는 중';

  return (
    <View style={styles.photoFrame}>
      <View style={styles.photoWrap}>
        {phase === 'ready' && photoUrl ? (
          <Image accessibilityLabel={accessibilityLabel} resizeMode="cover" source={{ uri: photoUrl }} style={styles.photo} />
        ) : (
          <View style={styles.photoFallback}>
            <Text style={styles.photoEmoji}>{fallbackEmoji}</Text>
            <Text style={styles.photoStatus}>{statusText}</Text>
          </View>
        )}
      </View>
      <DownloadButton onPress={flashGalleryToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  photoFrame: { position: 'relative' },
  photoWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: palette.soft,
    minHeight: 220,
    justifyContent: 'center',
  },
  photo: { width: '100%', height: 240 },
  photoFallback: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  photoEmoji: { fontFamily: emojiFont, fontSize: 36, backgroundColor: 'transparent' },
  photoStatus: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '600' },
});
