import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontFamily, palette } from '@/constants/design';
import { phraseStatusCopy, type PhraseSendStatus } from '@/lib/liveAssistCopy';

export function PhraseCard({
  phrase,
  status = 'idle',
  selected = false,
  pressed = false,
  onPress,
}: {
  phrase: string;
  status?: PhraseSendStatus;
  selected?: boolean;
  pressed?: boolean;
  onPress?: () => void;
}) {
  const statusCopy = phraseStatusCopy(status);
  const body = (
    <>
      <Text style={styles.phrase}>{phrase}</Text>
      {statusCopy ? (
        <Text style={[styles.status, status === 'failed' && styles.failed, status === 'done' && styles.done]}>
          {statusCopy}
        </Text>
      ) : null}
    </>
  );
  const cardStyle = (isPressed: boolean) => [
    styles.card,
    selected && styles.selected,
    (pressed || isPressed) && styles.pressed,
    status === 'sending' && styles.busy,
  ];
  if (!onPress) return <View style={cardStyle(false)}>{body}</View>;
  return (
    <Pressable
      accessibilityHint={statusCopy ?? undefined}
      accessibilityRole="button"
      disabled={status === 'sending' || status === 'done'}
      onPress={onPress}
      style={({ pressed: isPressed }) => cardStyle(isPressed)}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderColor: palette.line,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 92,
    justifyContent: 'center',
    gap: 6,
  },
  selected: {
    borderColor: palette.key,
    backgroundColor: palette.keySoft,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    backgroundColor: '#D7DCE8',
    borderColor: '#C5CAD8',
  },
  busy: {
    backgroundColor: '#D7DCE8',
  },
  phrase: {
    color: palette.ink,
    fontFamily,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 23,
    textAlign: 'left',
    width: '100%',
    flexShrink: 1,
  },
  status: {
    color: palette.key,
    fontFamily,
    fontSize: 12,
    fontWeight: '700',
  },
  done: { color: palette.success },
  failed: { color: palette.danger },
});
