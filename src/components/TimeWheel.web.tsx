import { useEffect, useRef, useState } from 'react';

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
  const [focused, setFocused] = useState(false);
  const onChangeRef = useRef(onChange);
  const valuesRef = useRef(values);
  const valueRef = useRef(value);
  const index = Math.max(0, values.indexOf(value));
  const previous = index > 0 ? values[index - 1] : undefined;
  const selected = values[index] ?? value;
  const next = index < values.length - 1 ? values[index + 1] : undefined;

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
      aria-valuenow={selected}
      aria-valuetext={format(selected)}
      ref={ref}
      role="spinbutton"
      style={{
        width: '100%',
        height: 72,
        position: 'relative',
        color: palette.ink,
        fontFamily: `${fontFamily}, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`,
        fontSize: 15,
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        cursor: 'ns-resize',
        outline: 'none',
        boxShadow: focused ? `inset 0 0 0 2px ${palette.key}` : 'none',
      }}
      tabIndex={0}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const delta = event.key === 'ArrowUp' ? 1 : -1;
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
      {previous !== undefined ? (
        <div aria-hidden style={{ position: 'absolute', top: -6, left: 0, right: 0, height: 28, lineHeight: '28px', textAlign: 'center', fontWeight: 600, opacity: 0.3 }}>
          {format(previous)}
        </div>
      ) : null}
      <div style={{ position: 'absolute', top: 22, left: 0, right: 0, height: 28, lineHeight: '28px', textAlign: 'center', fontWeight: 700 }}>
        {format(selected)}
      </div>
      {next !== undefined ? (
        <div aria-hidden style={{ position: 'absolute', top: 50, left: 0, right: 0, height: 28, lineHeight: '28px', textAlign: 'center', fontWeight: 600, opacity: 0.3 }}>
          {format(next)}
        </div>
      ) : null}
    </div>
  );
}
