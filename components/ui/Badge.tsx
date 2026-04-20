import { View, Text } from 'react-native';
import { useThemeColors, radius, spacing, typography } from '@/constants/theme';

export type BadgeTone = 'neutral' | 'teal' | 'amber' | 'coral' | 'primary';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const colors = useThemeColors();
  const toneMap: Record<BadgeTone, { bg: string; fg: string }> = {
    neutral: { bg: colors.border, fg: colors.textSecondary },
    teal: { bg: colors.tealLight, fg: colors.teal },
    amber: { bg: colors.amberLight, fg: colors.amber },
    coral: { bg: colors.coralLight, fg: colors.coral },
    primary: { bg: colors.primaryLight, fg: colors.primary },
  };
  const t = toneMap[tone];

  return (
    <View
      style={{
        backgroundColor: t.bg,
        paddingHorizontal: spacing.md,
        paddingVertical: 4,
        borderRadius: radius.full,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={[typography.tiny, { color: t.fg }]}>{label}</Text>
    </View>
  );
}
