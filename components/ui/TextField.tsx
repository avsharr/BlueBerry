import {
  TextInput,
  View,
  Text,
  type TextInputProps,
} from 'react-native';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function TextField({ label, error, style, ...rest }: TextFieldProps) {
  const colors = useThemeColors();

  return (
    <View style={{ gap: spacing.xs }}>
      {label && (
        <Text style={[typography.label, { color: colors.textSecondary }]}>
          {label}
        </Text>
      )}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[
          {
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: error ? colors.coral : colors.border,
            borderRadius: radius.md,
            paddingHorizontal: spacing.lg,
            height: 48,
            color: colors.textPrimary,
            fontSize: typography.body.fontSize,
          },
          style,
        ]}
        {...rest}
      />
      {error && (
        <Text style={[typography.caption, { color: colors.coral }]}>
          {error}
        </Text>
      )}
    </View>
  );
}
