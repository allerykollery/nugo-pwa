import { useEffect, useRef, useState } from 'react';

import { PhraseCard } from '@/components/PhraseCard';
import type { PhraseSendStatus } from '@/lib/liveAssistCopy';

export function PhraseStrip({
  phrases,
  statusFor,
  selectedIndex = null,
  onSelect,
}: {
  phrases: string[];
  statusFor?: (phrase: string) => PhraseSendStatus;
  selectedIndex?: number | null;
  onSelect: (index: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const pointer = useRef<{ x: number; y: number; moved: boolean; index: number } | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const amount = Math.round(node.clientWidth * 0.82);
      node.scrollBy({ left: event.key === 'ArrowRight' ? amount : -amount, behavior: 'smooth' });
    };
    node.addEventListener('keydown', onKey);
    return () => node.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const gesture = pointer.current;
      if (!gesture) return;
      if (Math.abs(event.clientX - gesture.x) > 8 || Math.abs(event.clientY - gesture.y) > 8) {
        gesture.moved = true;
        setPressed(null);
      }
    };
    const finish = (shouldSend: boolean) => {
      const gesture = pointer.current;
      pointer.current = null;
      setPressed(null);
      if (!shouldSend || !gesture || gesture.moved) return;
      onSelectRef.current(gesture.index);
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, []);

  return (
    <div
      aria-label="빠른 문구"
      ref={scroller}
      role="listbox"
      style={{
        display: 'flex',
        gap: 10,
        overflowX: 'auto',
        scrollSnapType: 'x mandatory',
        padding: '2px 36px 6px 0',
        outline: 'none',
        touchAction: 'pan-x',
        WebkitOverflowScrolling: 'touch',
      }}
      tabIndex={0}>
      {phrases.map((phrase, index) => (
        <div
          key={`${index}:${phrase}`}
          role="option"
          aria-selected={selectedIndex === index}
          style={{
            flex: '0 0 78%',
            maxWidth: 280,
            minWidth: 200,
            scrollSnapAlign: 'start',
            userSelect: 'none',
            cursor: 'pointer',
          }}
          onPointerDown={(event) => {
            pointer.current = { x: event.clientX, y: event.clientY, moved: false, index };
            setPressed(index);
          }}>
          <PhraseCard
            phrase={phrase}
            pressed={pressed === index}
            selected={selectedIndex === index}
            status={statusFor?.(phrase) ?? 'idle'}
          />
        </div>
      ))}
    </div>
  );
}
