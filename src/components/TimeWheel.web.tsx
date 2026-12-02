import { useEffect, useRef } from 'react';

import { fontFamily, palette } from '@/constants/design';

export function TimeWheel({
  values,
  value,
  onChange,
  label,
  format = (item) => String(item),
}: {
  values: number[];
  value: number;
  onChange: (value: number) => void;
  label: string;
  format?: (value: number) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const valuesRef = useRef(values);
  const valueRef = useRef(value);
  const index = Math.max(0, values.indexOf(value));

  useEffect(() => {
    onChangeRef.current = onChange;
    valuesRef.current = values;
    valueRef.current = value;
  });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const step = (delta: number) => {
      const items = valuesRef.current;
      const current = Math.max(0, items.indexOf(valueRef.current));
      const next = items[Math.min(items.length - 1, Math.max(0, current + delta))];
      if (next !== undefined && next !== valueRef.current) onChangeRef.current(next);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.deltaY === 0) return;
      step(event.deltaY > 0 ? 1 : -1);
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, []);

  const drag = useRef<{ y: number } | null>(null);

  return (
    <div
      aria-label={label}
      aria-valuemax={values[values.length - 1]}
      aria-valuemin={values[0]}
      aria-valuenow={values[index]}
      aria-valuetext={format(values[index] ?? value)}
      ref={ref}
      role="spinbutton"
      style={{
        width: '100%',
        height: 40,
        borderRadius: 12,
        background: palette.soft,
        color: palette.ink,
        fontFamily: `${fontFamily}, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`,
        fontSize: 15,
        fontWeight: 700,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
      }}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const next = values[Math.min(values.length - 1, Math.max(0, index + delta))];
        if (next !== undefined && next !== value) onChange(next);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { y: event.clientY };
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const delta = event.clientY - drag.current.y;
        if (Math.abs(delta) < 18) return;
        drag.current.y = event.clientY;
        const next = values[Math.min(values.length - 1, Math.max(0, index + (delta > 0 ? -1 : 1)))];
        if (next !== undefined && next !== value) onChange(next);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
    >
      {format(values[index] ?? value)}
    </div>
  );
}
