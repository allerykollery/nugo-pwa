import { createElement, useCallback, useEffect, useState } from 'react';
import {
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { emojiFont, fontFamily, palette } from '@/constants/design';
import { formatVisitTime } from '@/lib/visits';
import { getGsDownloadUrl } from '@/services/deliveryEvents';
import { useAppState } from '@/state/AppState';

export function DeliveryPopup() {
  const { deliveryEvents, openedEntry, closeVisit } = useAppState();
  const { height } = useWindowDimensions();
  const [toast] = useState(() => new Animated.Value(0));
  const [toastVisible, setToastVisible] = useState(false);
  const event =
    openedEntry?.collection === 'delivery_events'
      ? deliveryEvents.find((item) => item.eventId === openedEntry.id)
      : null;

  const showToast = useCallback(() => {
    setToastVisible(true);
    toast.stopAnimation();
    toast.setValue(1);
    Animated.sequence([
      Animated.delay(1400),
      Animated.timing(toast, { duration: 500, toValue: 0, useNativeDriver: false }),
    ]).start(({ finished }) => {
      if (finished) setToastVisible(false);
    });
  }, [toast]);

  if (!event) return null;

  return (
    <Modal animationType="fade" onRequestClose={closeVisit} transparent visible>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="닫기" accessibilityRole="button" hitSlop={8} onPress={closeVisit} style={styles.close}>
              <LineIcon color={palette.key} name="close" size={20} />
            </Pressable>
            <View style={styles.headerText}>
              <Text style={styles.title}>택배</Text>
              <Text style={styles.time}>{formatVisitTime(event.startedAt, true)}</Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: Math.min(height * 0.68, 560) }}>
            <AfterPhoto
              key={`${event.eventId}:${event.afterPhotoGsUrl}:${event.uploadedToStorage}`}
              afterPhotoGsUrl={event.afterPhotoGsUrl}
              eventId={event.eventId}
              onDownloadPress={showToast}
              uploadedToStorage={event.uploadedToStorage}
            />
            <Text style={styles.notice}>문 앞에 새로운 물체 후보가 감지됐어요.</Text>
          </ScrollView>

          {toastVisible ? (
            <Animated.View pointerEvents="none" style={[styles.toast, { opacity: toast }]}>
              <Text style={styles.toastText}>갤러리에 저장되었습니다</Text>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function AfterPhoto({
  eventId,
  uploadedToStorage,
  afterPhotoGsUrl,
  onDownloadPress,
}: {
  eventId: string;
  uploadedToStorage: boolean;
  afterPhotoGsUrl: string | null;
  onDownloadPress: () => void;
}) {
  const waiting = !uploadedToStorage || !afterPhotoGsUrl;
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (waiting || !afterPhotoGsUrl) return;
    let cancelled = false;
    getGsDownloadUrl(afterPhotoGsUrl)
      .then((url) => {
        if (cancelled) return;
        if (!url) {
          setFailed(true);
          return;
        }
        setPhotoUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [afterPhotoGsUrl, eventId, waiting]);

  const photoState = waiting || (!photoUrl && !failed) ? 'uploading' : failed || !photoUrl ? 'error' : 'ready';

  return (
    <View style={styles.photoFrame}>
      <View style={styles.photoWrap}>
        {photoState === 'ready' && photoUrl ? (
          <Image accessibilityLabel="문 앞 사진" resizeMode="cover" source={{ uri: photoUrl }} style={styles.photo} />
        ) : (
          <View style={styles.photoFallback}>
            <Text style={styles.photoEmoji}>📦</Text>
            <Text style={styles.photoStatus}>
              {photoState === 'error' ? '사진을 불러올 수 없어요' : '사진 업로드 중'}
            </Text>
          </View>
        )}
      </View>
      <DownloadButton onPress={onDownloadPress} />
    </View>
  );
}

function DownloadButton({ onPress }: { onPress: () => void }) {
  const icon = <LineIcon color={palette.key} name="download" size={18} />;
  if (Platform.OS === 'web') {
    return createElement(
      'button',
      {
        'aria-label': '다운로드',
        onClick: (event: { preventDefault: () => void; stopPropagation: () => void }) => {
          event.preventDefault();
          event.stopPropagation();
          onPress();
        },
        style: {
          position: 'absolute',
          top: 12,
          right: 12,
          width: 40,
          height: 40,
          borderRadius: 14,
          border: 'none',
          background: palette.surface,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 6px 14px rgba(28, 35, 51, 0.12)',
          zIndex: 4,
          padding: 0,
        },
        type: 'button',
      },
      icon,
    );
  }

  return (
    <Pressable
      accessibilityLabel="다운로드"
      accessibilityRole="button"
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.download, pressed && styles.pressed]}>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 28, 46, 0.46)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: palette.surface,
    borderRadius: 28,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 2 },
  title: { color: palette.ink, fontFamily, fontSize: 22, fontWeight: '800' },
  time: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500' },
  body: { paddingHorizontal: 18, paddingBottom: 22, gap: 14 },
  notice: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '500', lineHeight: 23 },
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
    zIndex: 2,
    boxShadow: '0 6px 14px rgba(28, 35, 51, 0.12)',
  },
  toast: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 18,
    alignItems: 'center',
    backgroundColor: palette.key,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    zIndex: 6,
  },
  toastText: { color: palette.surface, fontFamily, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
