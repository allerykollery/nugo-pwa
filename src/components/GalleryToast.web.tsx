import { fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export function GalleryToast() {
  const { galleryToastVisible } = useAppState();
  if (!galleryToastVisible) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 96,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 99999,
        pointerEvents: 'none',
      }}>
      <div
        style={{
          background: palette.key,
          color: palette.surface,
          fontFamily,
          fontSize: 12,
          fontWeight: 600,
          borderRadius: 999,
          padding: '10px 16px',
          boxShadow: '0 8px 18px rgba(28, 35, 51, 0.16)',
        }}>
        갤러리에 저장되었습니다
      </div>
    </div>
  );
}
