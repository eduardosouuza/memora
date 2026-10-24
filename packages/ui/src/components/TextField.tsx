import { useId, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { MAX_FONT_SCALE } from '../tokens';
import { Text } from './Text';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  helperText?: string;
  errorText?: string;
}

/** Rótulo sempre visível (placeholder não substitui label); erro anunciado via live region. */
export function TextField({ label, helperText, errorText, editable = true, ...rest }: TextFieldProps) {
  const { colors, radii, spacing, typography, touchTarget } = useTheme();
  const [focused, setFocused] = useState(false);
  const id = useId();
  const hasError = !!errorText;
  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="label" nativeID={`${id}-label`}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityLabelledBy={`${id}-label`}
        accessibilityHint={errorText ?? helperText}
        accessibilityState={{ disabled: !editable }}
        allowFontScaling
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        editable={editable}
        placeholderTextColor={colors.textSecondary}
        onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
        style={{
          minHeight: touchTarget.comfortable,
          paddingHorizontal: spacing.md,
          borderRadius: radii.md,
          borderWidth: focused || hasError ? 2 : 1,
          borderColor: hasError ? colors.danger : focused ? colors.focus : colors.borderStrong,
          backgroundColor: editable ? colors.background : colors.disabledBackground,
          color: editable ? colors.textPrimary : colors.disabledText,
          fontSize: typography.body.fontSize,
        }}
        {...rest}
      />
      {hasError ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">{errorText}</Text>
      ) : helperText ? (
        <Text variant="caption" color="textSecondary">{helperText}</Text>
      ) : null}
    </View>
  );
}
