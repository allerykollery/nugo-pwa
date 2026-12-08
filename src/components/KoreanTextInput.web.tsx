import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamily, palette } from '@/constants/design';

export function KoreanTextInput({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  style,
  onFocusChange,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  onFocusChange?: (focused: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const focused = useRef(false);
  const composing = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || composing.current || node.value === value) return;
    if (focused.current && value !== '') return;
    node.value = value;
  }, [value]);

  return (
    <View style={[styles.shell, style]}>
      <input
        aria-label={accessibilityLabel}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        defaultValue={value}
        lang="ko"
        onBlur={() => {
          focused.current = false;
          composing.current = false;
          onFocusChange?.(false);
          onChangeText(ref.current?.value ?? '');
        }}
        onChange={(event) => onChangeText(event.currentTarget.value)}
        onCompositionEnd={(event) => {
          composing.current = false;
          onChangeText(event.currentTarget.value);
        }}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionUpdate={() => {
          composing.current = true;
        }}
        onFocus={() => {
          focused.current = true;
          onFocusChange?.(true);
        }}
        placeholder={placeholder}
        ref={ref}
        style={{
          width: '100%',
          border: 'none',
          outline: 'none',
          background: 'transparent',
          color: palette.ink,
          fontFamily: `${fontFamily}, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`,
          fontSize: 15,
          fontWeight: 500,
          padding: 0,
          paddingRight: 28,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: palette.soft,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
});
