import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
  const drag = useRef<number | null>(null);
  const index = Math.max(0, values.indexOf(value));
  const previous = index > 0 ? values[index - 1] : undefined;
  const selected = values[index] ?? value;
  const next = index < values.length - 1 ? values[index + 1] : undefined;
  const step = (delta: number) => {
    const next = values[Math.min(values.length - 1, Math.max(0, index + delta))];
    if (next !== undefined && next !== value) onChange(next);
  };

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="adjustable"
      style={styles.wheel}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => {
        drag.current = event.nativeEvent.pageY;
      }}
      onResponderMove={(event) => {
        if (drag.current === null) return;
        const delta = event.nativeEvent.pageY - drag.current;
        if (Math.abs(delta) < 18) return;
        drag.current = event.nativeEvent.pageY;
        step(delta > 0 ? -1 : 1);
      }}
      onResponderRelease={() => {
        drag.current = null;
      }}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') step(1);
        if (event.nativeEvent.actionName === 'decrement') step(-1);
      }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}>
      {previous !== undefined ? <Text style={[styles.text, styles.previous]}>{format(previous)}</Text> : null}
      <Text style={[styles.text, styles.selected]}>{format(selected)}</Text>
      {next !== undefined ? <Text style={[styles.text, styles.next]}>{format(next)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wheel: {
    height: 72,
    position: 'relative',
    overflow: 'hidden',
  },
  text: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 28,
    color: palette.ink,
    fontFamily,
    fontSize: 15,
    lineHeight: 28,
    textAlign: 'center',
  },
  previous: { top: -6, fontWeight: '600', opacity: 0.3 },
  selected: { top: 22, fontWeight: '700' },
  next: { top: 50, fontWeight: '600', opacity: 0.3 },
});
