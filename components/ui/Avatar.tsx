import { View, Text } from 'react-native';
import { useThemeColors, radius, typography } from '@/constants/theme';

export interface AvatarProps {
  name?: string | null;
  size?: number;
}

export function Avatar({ name, size = 44 }: AvatarProps) {
  const colors = useThemeColors();
  const initials = (name ?? 'VM')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.full,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={[
          typography.bodyBold,
          { color: colors.primary, fontSize: size * 0.4 },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}
