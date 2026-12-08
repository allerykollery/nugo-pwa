import { StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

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
  return (
    <View style={[styles.shell, style]}>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        onBlur={() => onFocusChange?.(false)}
        onChangeText={onChangeText}
        onFocus={() => onFocusChange?.(true)}
        placeholder={placeholder}
        placeholderTextColor="#B0B6C4"
        style={styles.input}
        value={value}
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
  input: {
    minHeight: 24,
    color: palette.ink,
    fontFamily,
    fontSize: 15,
    fontWeight: '500',
    padding: 0,
  },
});
