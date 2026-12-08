import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { MORE_PHRASES, phraseStatusCopy, type PhraseSendStatus } from '@/lib/liveAssistCopy';
import { FREQUENT_PHRASE_COUNT } from '@/services/quickPhrases';

export function PhraseGrid({
  phrases,
  sendingText,
  selectedText,
  expanded,
  onExpand,
  onPress,
}: {
  phrases: string[];
  sendingText?: string | null;
  selectedText?: string | null;
  expanded: boolean;
  onExpand: () => void;
  onPress: (phrase: string) => void;
}) {
  const visible = expanded ? phrases : phrases.slice(0, FREQUENT_PHRASE_COUNT);
  const rest = phrases.length > FREQUENT_PHRASE_COUNT;

  return (
    <View style={styles.wrap}>
      <View style={styles.grid}>
        {visible.map((phrase) => {
          const status: PhraseSendStatus = sendingText === phrase ? 'sending' : 'idle';
          const statusCopy = phraseStatusCopy(status);
          return (
            <Pressable
              accessibilityHint={statusCopy ?? undefined}
              accessibilityRole="button"
              disabled={status === 'sending'}
              key={phrase}
              onPress={() => onPress(phrase)}
              style={({ pressed }) => [
                styles.button,
                selectedText === phrase && styles.selected,
                pressed && styles.pressed,
                status === 'sending' && styles.busy,
              ]}>
              <Text style={styles.phrase}>{phrase}</Text>
              {statusCopy ? <Text style={styles.status}>{statusCopy}</Text> : null}
            </Pressable>
          );
        })}
      </View>
      {rest && !expanded ? (
        <Pressable
          accessibilityRole="button"
          onPress={onExpand}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <Text style={styles.moreText}>{MORE_PHRASES}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    width: '48%',
    flexGrow: 1,
    flexBasis: '46%',
    backgroundColor: palette.surface,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    minHeight: 48,
    justifyContent: 'center',
    gap: 4,
  },
  selected: {
    borderColor: palette.key,
    backgroundColor: palette.keySoft,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  busy: { backgroundColor: '#D7DCE8' },
  phrase: {
    color: palette.ink,
    fontFamily,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
  },
  status: {
    color: palette.key,
    fontFamily,
    fontSize: 11,
    fontWeight: '700',
  },
  more: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: {
    color: palette.key,
    fontFamily,
    fontSize: 13,
    fontWeight: '700',
  },
});
