import { View, Text, Pressable } from 'react-native';
import { Card } from '@/components/ui/Card';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';
import type { AIInsight } from '@/types';

export interface InsightBannerProps {
  insight: AIInsight;
  onPress?: (insight: AIInsight) => void;
}

export function InsightBanner({ insight, onPress }: InsightBannerProps) {
  const colors = useThemeColors();
  const tintMap = {
    info: colors.primaryLight,
    warning: colors.amberLight,
    critical: colors.coralLight,
  } as const;
  const accentMap = {
    info: colors.primary,
    warning: colors.amber,
    critical: colors.coral,
  } as const;

  const iconMap = {
    pattern: '🔍',
    recommendation: '💡',
    anomaly: '⚠️',
    milestone: '🎉',
  } as const;

  return (
    <Pressable onPress={() => onPress?.(insight)}>
      <Card
        variant="tinted"
        tint={tintMap[insight.severity]}
        style={{ gap: spacing.xs }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text style={{ fontSize: 20 }}>{iconMap[insight.insight_type]}</Text>
          <Text
            style={[
              typography.bodyBold,
              { color: accentMap[insight.severity], flex: 1 },
            ]}
          >
            {insight.title}
          </Text>
        </View>
        <Text
          style={[typography.body, { color: colors.textPrimary }]}
          numberOfLines={3}
        >
          {insight.body}
        </Text>
        <Text
          style={[
            typography.caption,
            { color: accentMap[insight.severity], marginTop: spacing.xs },
          ]}
        >
          Подробнее →
        </Text>
      </Card>
    </Pressable>
  );
}
