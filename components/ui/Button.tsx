import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  type PressableProps,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useThemeColors, radius, spacing, typography } from '@/constants/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  style?: ViewStyle;
}

export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const colors = useThemeColors();

  const sizeStyles: Record<Size, { h: number; px: number; font: TextStyle }> = {
    sm: { h: 36, px: spacing.md, font: typography.label },
    md: { h: 48, px: spacing.lg, font: typography.bodyBold },
    lg: { h: 56, px: spacing.xl, font: typography.bodyBold },
  };
  const s = sizeStyles[size];

  const variantStyles: Record<
    Variant,
    { bg: string; color: string; border?: string }
  > = {
    primary: { bg: colors.primary, color: '#FFFFFF' },
    secondary: {
      bg: 'transparent',
      color: colors.primary,
      border: colors.border,
    },
    ghost: { bg: 'transparent', color: colors.textPrimary },
    danger: { bg: colors.coral, color: '#FFFFFF' },
  };
  const v = variantStyles[variant];

  return (
    <Pressable
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: s.h,
          paddingHorizontal: s.px,
          backgroundColor: v.bg,
          borderRadius: radius.full,
          borderWidth: v.border ? 1 : 0,
          borderColor: v.border,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'auto',
        },
        styles.base,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={v.color} />
      ) : (
        <>
          {leftIcon}
          <Text style={[s.font, { color: v.color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
