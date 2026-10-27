// @ts-expect-error Expo web bundles react-dom without a separate types package.
import { createPortal } from 'react-dom';

import { fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export function GalleryToast() {
  const { galleryToastVisible } = useAppState();
  if (!galleryToastVisible || typeof document === 'undefined') return null;

  return createPortal(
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
    </div>,
    document.body,
  );
}
