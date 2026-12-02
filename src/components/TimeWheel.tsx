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
      <Text style={styles.text}>{format(values[index] ?? value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wheel: {
    height: 40,
    borderRadius: 12,
    backgroundColor: palette.soft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '700' },
});
