import { LineIcon } from '@/components/LineIcon';
import { palette } from '@/constants/design';

function showSavedToast() {
  document.getElementById('nugo-gallery-toast')?.remove();
  const toast = document.createElement('div');
  toast.id = 'nugo-gallery-toast';
  toast.textContent = '갤러리에 저장되었습니다';
  toast.setAttribute(
    'style',
    [
      'position:fixed',
      'left:50%',
      'bottom:96px',
      'transform:translateX(-50%)',
      `background:${palette.key}`,
      `color:${palette.surface}`,
      'font-family:Paperlogy, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
      'font-size:12px',
      'font-weight:600',
      'border-radius:999px',
      'padding:10px 16px',
      'z-index:2147483647',
      'pointer-events:none',
      'box-shadow:0 8px 18px rgba(28, 35, 51, 0.16)',
      'animation:nugo-toast-fade 1.8s ease forwards',
    ].join(';'),
  );
  if (!document.getElementById('nugo-toast-fade-style')) {
    const style = document.createElement('style');
    style.id = 'nugo-toast-fade-style';
    style.textContent =
      '@keyframes nugo-toast-fade {0%{opacity:0;transform:translateX(-50%) translateY(8px)}12%{opacity:1;transform:translateX(-50%) translateY(0)}70%{opacity:1}100%{opacity:0}}';
    document.head.appendChild(style);
  }
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 1800);
}

export function DownloadButton({ onPress }: { onPress: () => void }) {
  return (
    <button
      aria-label="다운로드"
      id="nugo-download-photo"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onPress();
        showSavedToast();
      }}
      style={{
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
      }}
      type="button">
      <LineIcon color={palette.key} name="download" size={18} />
    </button>
  );
}
