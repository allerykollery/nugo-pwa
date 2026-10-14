import { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { fontFamily, palette } from '@/constants/design';

export function KoreanTextInput({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  style,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const focused = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || focused.current || node.value === value) return;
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
          onChangeText(ref.current?.value ?? '');
        }}
        onChange={(event) => onChangeText(event.currentTarget.value)}
        onFocus={() => {
          focused.current = true;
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
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.soft,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
});
