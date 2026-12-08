import { useRef } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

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
  const scroll = useRef<ScrollView>(null);
  const moved = useRef(false);
  const startX = useRef(0);
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(280, Math.max(200, width - 92));

  return (
    <ScrollView
      accessibilityRole="adjustable"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      contentContainerStyle={styles.row}
      decelerationRate="fast"
      horizontal
      keyboardShouldPersistTaps="handled"
      onAccessibilityAction={(event) => {
        const offset = event.nativeEvent.actionName === 'increment' ? cardWidth + 10 : -(cardWidth + 10);
        scroll.current?.scrollTo({ x: Math.max(0, offset), animated: true });
      }}
      onScrollBeginDrag={() => {
        moved.current = true;
      }}
      onScrollEndDrag={() => {
        requestAnimationFrame(() => {
          moved.current = false;
        });
      }}
      onTouchStart={(event) => {
        moved.current = false;
        startX.current = event.nativeEvent.pageX;
      }}
      onTouchMove={(event) => {
        if (Math.abs(event.nativeEvent.pageX - startX.current) > 8) moved.current = true;
      }}
      ref={scroll}
      showsHorizontalScrollIndicator={false}
      snapToAlignment="start"
      snapToInterval={cardWidth + 10}>
      {phrases.map((phrase, index) => (
        <View key={`${index}:${phrase}`} style={[styles.slot, { width: cardWidth }]}>
          <PhraseCard
            phrase={phrase}
            selected={selectedIndex === index}
            status={statusFor?.(phrase) ?? 'idle'}
            onPress={() => {
              if (moved.current) return;
              onSelect(index);
            }}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10, paddingRight: 36, paddingVertical: 2 },
  slot: { flexShrink: 0 },
});
