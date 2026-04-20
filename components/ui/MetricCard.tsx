import { View, Text, Pressable } from 'react-native';
import { Card } from './Card';
import {
  useThemeColors,
  spacing,
  typography,
  radius,
} from '@/constants/theme';
import { METRICS, getMetricZone } from '@/constants/metrics';
import type { MetricType } from '@/types';

export interface MetricCardProps {
  type: MetricType;
  value: number | null;
  // Тренд: процентное изменение за неделю, знак — направление.
  trendPct?: number | null;
  onPress?: () => void;
}

export function MetricCard({ type, value, trendPct, onPress }: MetricCardProps) {
  const colors = useThemeColors();
  const meta = METRICS[type];

  const zone = value !== null ? getMetricZone(type, value) : 'normal';
  const zoneColor =
    zone === 'normal'
      ? colors.teal
      : zone === 'warn'
        ? colors.amber
        : colors.coral;

  const trend = trendPct ?? null;
  const trendColor =
    trend === null
      ? colors.textMuted
      : trend > 2
        ? colors.coral
        : trend < -2
          ? colors.teal
          : colors.textMuted;
  const trendArrow = trend === null ? '—' : trend > 0 ? '↑' : trend < 0 ? '↓' : '→';

  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <Card padding="lg" style={{ flex: 1, gap: spacing.xs }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {meta.icon} {meta.shortLabel}
          </Text>
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: radius.full,
              backgroundColor: zoneColor,
            }}
          />
        </View>

        <Text style={[typography.h2, { color: colors.textPrimary }]}>
          {value !== null ? formatValue(value) : '—'}
        </Text>
        <Text style={[typography.tiny, { color: colors.textMuted }]}>
          {meta.unit}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            marginTop: spacing.xs,
          }}
        >
          <Text style={[typography.caption, { color: trendColor }]}>
            {trendArrow} {trend === null ? 'нет данных' : `${Math.abs(trend).toFixed(1)}% / 7д`}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

function formatValue(v: number): string {
  if (v >= 1000) return v.toFixed(0);
  if (Number.isInteger(v)) return v.toString();
  return v.toFixed(1);
}
