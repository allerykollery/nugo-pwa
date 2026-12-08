import { Pressable, StyleSheet, Text } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { phraseStatusCopy, type PhraseSendStatus } from '@/lib/liveAssistCopy';

export function PhraseGrid({
  phrases,
  sendingText,
  selectedText,
  onPress,
}: {
  phrases: string[];
  sendingText?: string | null;
  selectedText?: string | null;
  onPress: (phrase: string) => void;
}) {
  return (
    <>
      {phrases.map((phrase) => {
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
    </>
  );
}

const styles = StyleSheet.create({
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
    alignItems: 'flex-start',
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
    textAlign: 'left',
    width: '100%',
  },
  status: {
    color: palette.key,
    fontFamily,
    fontSize: 11,
    fontWeight: '700',
  },
});
