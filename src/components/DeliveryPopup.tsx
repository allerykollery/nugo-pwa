import { useEffect, useState } from 'react';
// @ts-expect-error Expo web bundles react-dom without a separate types package.
import { createPortal } from 'react-dom';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { DownloadButton } from '@/components/DownloadButton';
import { LineIcon } from '@/components/LineIcon';
import { emojiFont, fontFamily, palette } from '@/constants/design';
import { formatVisitTime } from '@/lib/visits';
import { getGsDownloadUrl } from '@/services/deliveryEvents';
import { useAppState } from '@/state/AppState';

export function DeliveryPopup() {
  const { deliveryEvents, openedEntry, closeVisit } = useAppState();
  const { height } = useWindowDimensions();
  const [toastVisible, setToastVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const event =
    openedEntry?.collection === 'delivery_events'
      ? deliveryEvents.find((item) => item.eventId === openedEntry.id)
      : null;

  useEffect(() => {
    setMounted(true);
    if (typeof window === 'undefined') return;
    const show = () => {
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 1800);
    };
    window.addEventListener('nugo-show-gallery-toast', show);
    return () => window.removeEventListener('nugo-show-gallery-toast', show);
  }, []);

  const toast =
    mounted && toastVisible && typeof document !== 'undefined'
      ? createPortal(
          <div
            id="nugo-gallery-toast"
            style={{
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 96,
              display: 'flex',
              justifyContent: 'center',
              zIndex: 2147483647,
              pointerEvents: 'none',
              animation: 'nugo-toast-fade 1.8s ease forwards',
            }}>
            <style>{`
              @keyframes nugo-toast-fade {
                0% { opacity: 0; transform: translateY(8px); }
                12% { opacity: 1; transform: translateY(0); }
                70% { opacity: 1; }
                100% { opacity: 0; }
              }
            `}</style>
            <div
              style={{
                background: '#27365F',
                color: '#FFFFFF',
                fontFamily: 'Paperlogy, sans-serif',
                fontSize: 12,
                fontWeight: 600,
                borderRadius: 999,
                padding: '10px 16px',
                boxShadow: '0 8px 18px rgba(28, 35, 51, 0.16)',
              }}>
              갤러리에 저장되었습니다
            </div>
          </div>,
          document.body,
        )
      : null;

  if (!event) return toast;

  return (
    <>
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
              onDownloadPress={() => {
                if (typeof window !== 'undefined') window.dispatchEvent(new Event('nugo-show-gallery-toast'));
              }}
              uploadedToStorage={event.uploadedToStorage}
            />
            <Text style={styles.notice}>문 앞에 새로운 물체 후보가 감지됐어요.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
    {toast}
    </>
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
});
