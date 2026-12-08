import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LineIcon } from '@/components/LineIcon';
import { fontFamily, palette } from '@/constants/design';
import { aspectRatioValue, testPatternSize, type VideoAspect } from '@/lib/videoAspect';
import { openDoorPlayback, openTestPatternPlayback, type DoorPhase } from '@/services/doorPlayback';

const phaseLabel: Record<DoorPhase, string> = {
  connecting: '연결 중',
  playing: '재생 중',
  unavailable: '연결할 수 없음',
};

export function DoorStream({
  allowAudio = false,
  large = false,
  testPattern = false,
  previewAspect = '16:9',
  showFullscreen = false,
  onPreviewAspectChange,
}: {
  allowAudio?: boolean;
  large?: boolean;
  testPattern?: boolean;
  previewAspect?: VideoAspect;
  showFullscreen?: boolean;
  onPreviewAspectChange?: (aspect: VideoAspect) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<DoorPhase>(testPattern ? 'playing' : 'connecting');
  const [hasAudio, setHasAudio] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [liveAspect, setLiveAspect] = useState<number | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [phonePortrait, setPhonePortrait] = useState(true);
  const [phoneRect, setPhoneRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const sourceAspect = liveAspect ?? aspectRatioValue(previewAspect);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    const controller = new AbortController();
    node.muted = true;
    if (testPattern) {
      const size = testPatternSize(previewAspect);
      openTestPatternPlayback(node, controller.signal, size);
      return () => controller.abort();
    }
    openDoorPlayback(node, controller.signal, { withAudio: allowAudio })
      .then((playback) => {
        if (!controller.signal.aborted) {
          setHasAudio(playback.hasAudio);
          setPhase('playing');
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhase('unavailable');
      });
    return () => controller.abort();
  }, [allowAudio, previewAspect, testPattern]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    const syncSize = () => {
      if (node.videoWidth > 0 && node.videoHeight > 0) {
        setLiveAspect(node.videoWidth / node.videoHeight);
      }
    };
    node.addEventListener('loadedmetadata', syncSize);
    syncSize();
    return () => node.removeEventListener('loadedmetadata', syncSize);
  }, [previewAspect, testPattern]);

  useEffect(() => {
    const measure = () => {
      const node = document.getElementById('nugo-phone');
      if (!node) return;
      const rect = node.getBoundingClientRect();
      setPhonePortrait(node.clientHeight >= node.clientWidth);
      setPhoneRect({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  useEffect(() => {
    const overlay = overlayRef.current;
    const source = videoRef.current;
    if (!fullscreen || !overlay || !source) return;
    overlay.srcObject = source.srcObject;
    overlay.muted = source.muted;
    overlay.volume = source.volume;
    void overlay.play().catch(() => undefined);
    return () => {
      overlay.pause();
      overlay.srcObject = null;
    };
  }, [fullscreen, previewAspect]);

  const toggleSound = () => {
    const node = videoRef.current;
    if (!node || !hasAudio) return;
    const next = !soundOn;
    node.muted = !next;
    if (overlayRef.current) overlayRef.current.muted = !next;
    if (!next) {
      setSoundOn(false);
      return;
    }
    void node.play()
      .then(() => setSoundOn(true))
      .catch(() => {
        node.muted = true;
        setSoundOn(false);
      });
  };

  const videoStyle = {
    width: '100%',
    height: '100%',
    objectFit: 'contain' as const,
    background: '#151B2D',
  };

  const host = typeof document !== 'undefined' ? document.getElementById('nugo-phone') : null;
  const overlay =
    fullscreen && phoneRect && host ? createPortal(
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 80,
          background: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <div
          style={
            phonePortrait
              ? {
                  width: phoneRect.height,
                  height: phoneRect.width,
                  transform: 'rotate(90deg)',
                  flexShrink: 0,
                  background: '#151B2D',
                  overflow: 'hidden',
                }
              : { width: '100%', height: '100%', background: '#151B2D', flexShrink: 0 }
          }>
          <video
            autoPlay
            muted={!soundOn}
            playsInline
            ref={overlayRef}
            style={{ ...videoStyle, objectFit: 'cover' }}
          />
        </div>
        <button
          aria-label="전체 화면 닫기"
          onClick={() => setFullscreen(false)}
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 36,
            height: 36,
            border: 'none',
            borderRadius: 18,
            background: 'rgba(21, 27, 45, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
          type="button">
            <LineIcon color="#FFFFFF" name="close" size={18} />
          </button>
      </div>,
      host,
    ) : null;

  return (
    <View style={styles.wrap}>
      <View style={[styles.frame, large && styles.frameLarge, { aspectRatio: sourceAspect }]}>
        <video
          autoPlay
          key={`${testPattern ? previewAspect : 'live'}`}
          muted={!soundOn}
          playsInline
          ref={videoRef}
          style={videoStyle}
        />
        {showFullscreen ? (
          <Pressable
            accessibilityLabel="전체 화면"
            accessibilityRole="button"
            onPress={() => setFullscreen(true)}
            style={({ pressed }) => [styles.expandButton, pressed && styles.pressed]}>
            <LineIcon color="#FFFFFF" name="expand" size={16} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.statusRow}>
        <Text style={styles.status}>{testPattern ? '테스트 영상' : phaseLabel[phase]}</Text>
        {testPattern && onPreviewAspectChange ? (
          <View style={styles.aspectRow}>
            {(['16:9', '4:3'] as const).map((aspect) => (
              <Pressable
                accessibilityRole="button"
                key={aspect}
                onPress={() => onPreviewAspectChange(aspect)}
                style={[styles.aspectChip, previewAspect === aspect && styles.aspectChipOn]}>
                <Text style={[styles.aspectText, previewAspect === aspect && styles.aspectTextOn]}>{aspect}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {allowAudio && !testPattern ? (
          <Pressable
            accessibilityLabel={soundOn ? '소리 끄기' : '소리 켜기'}
            accessibilityRole="button"
            disabled={phase !== 'playing' || !hasAudio}
            onPress={toggleSound}
            style={({ pressed }) => [styles.soundButton, (phase !== 'playing' || !hasAudio) && styles.soundButtonDisabled, pressed && styles.pressed]}>
            <LineIcon color={soundOn ? palette.surface : palette.key} name={soundOn ? 'speaker' : 'speakerOff'} size={18} />
          </Pressable>
        ) : null}
      </View>
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  frame: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#151B2D',
  },
  frameLarge: { borderRadius: 18 },
  statusRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  status: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  soundButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.keySoft, alignItems: 'center', justifyContent: 'center' },
  soundButtonDisabled: { opacity: 0.45 },
  pressed: { opacity: 0.72 },
  expandButton: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(21, 27, 45, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aspectRow: { flexDirection: 'row', gap: 6 },
  aspectChip: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: palette.soft,
    justifyContent: 'center',
  },
  aspectChipOn: { backgroundColor: palette.key },
  aspectText: { color: palette.muted, fontFamily, fontSize: 11, fontWeight: '700' },
  aspectTextOn: { color: palette.surface },
});
