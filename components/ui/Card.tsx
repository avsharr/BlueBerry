import { View, StyleSheet, type ViewProps, type ViewStyle } from 'react-native';
import { useThemeColors, radius, spacing } from '@/constants/theme';

export interface CardProps extends ViewProps {
  padding?: keyof typeof spacing | 0;
  variant?: 'default' | 'outlined' | 'tinted';
  tint?: string;
}

export function Card({
  padding = 'lg',
  variant = 'default',
  tint,
  style,
  children,
  ...rest
}: CardProps) {
  const colors = useThemeColors();
  const p = padding === 0 ? 0 : spacing[padding];

  const baseStyle: ViewStyle = {
    backgroundColor:
      variant === 'tinted' ? (tint ?? colors.primaryLight) : colors.card,
    borderRadius: radius.lg,
    padding: p,
    borderWidth: variant === 'outlined' ? 1 : 0,
    borderColor: colors.border,
  };

  return (
    <View style={[baseStyle, styles.shadow, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
});
