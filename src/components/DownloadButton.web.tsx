import { useEffect, useRef } from 'react';

import { LineIcon } from '@/components/LineIcon';
import { palette } from '@/constants/design';

export function DownloadButton({ onPress }: { onPress: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      window.dispatchEvent(new Event('nugo-show-gallery-toast'));
      onPress();
    };
    node.addEventListener('click', onClick);
    return () => node.removeEventListener('click', onClick);
  }, [onPress]);

  return (
    <button
      aria-label="다운로드"
      id="nugo-download-photo"
      ref={ref}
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
