// Кольцевой прогресс индекса здоровья. SVG-реализация — нативная под React Native.

import { View, Text } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useThemeColors, typography } from '@/constants/theme';
import { healthScoreLabel } from '@/lib/health-score';

export interface HealthScoreRingProps {
  score: number; // 0..100
  size?: number;
  stroke?: number;
}

export function HealthScoreRing({
  score,
  size = 140,
  stroke = 12,
}: HealthScoreRingProps) {
  const colors = useThemeColors();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference * (1 - clamped / 100);

  const { label, color } = healthScoreLabel(clamped);
  const endColor =
    color === 'teal'
      ? colors.teal
      : color === 'amber'
        ? colors.amber
        : colors.coral;

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="hsGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.primary} />
            <Stop offset="1" stopColor={endColor} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="url(#hsGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          alignItems: 'center',
        }}
      >
        <Text style={[typography.h1, { color: colors.textPrimary }]}>
          {Math.round(clamped)}
        </Text>
        <Text style={[typography.tiny, { color: colors.textMuted }]}>
          {label}
        </Text>
      </View>
    </View>
  );
}
