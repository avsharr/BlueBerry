// Простой линейный тренд-график на Victory Native.

import { View } from 'react-native';
import {
  VictoryChart,
  VictoryLine,
  VictoryArea,
  VictoryAxis,
  VictoryTheme,
} from 'victory-native';
import { useThemeColors } from '@/constants/theme';
import type { TrendPoint } from '@/types';

export interface TrendLineProps {
  data: TrendPoint[];
  normalMin?: number;
  normalMax?: number;
  height?: number;
}

export function TrendLine({
  data,
  normalMin,
  normalMax,
  height = 180,
}: TrendLineProps) {
  const colors = useThemeColors();
  const chartData = data.map((p) => ({ x: new Date(p.date), y: p.value }));

  return (
    <View>
      <VictoryChart
        theme={VictoryTheme.material}
        height={height}
        padding={{ top: 12, bottom: 36, left: 44, right: 12 }}
        scale={{ x: 'time' }}
      >
        {normalMin !== undefined && normalMax !== undefined && (
          <VictoryArea
            data={chartData.map((d) => ({
              x: d.x,
              y: normalMax,
              y0: normalMin,
            }))}
            style={{
              data: {
                fill: colors.tealLight,
                opacity: 0.6,
                stroke: 'transparent',
              },
            }}
          />
        )}
        <VictoryAxis
          tickFormat={(t: Date) =>
            new Date(t).toLocaleDateString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
            })
          }
          style={{
            axis: { stroke: colors.border },
            tickLabels: { fill: colors.textMuted, fontSize: 10 },
            grid: { stroke: 'transparent' },
          }}
        />
        <VictoryAxis
          dependentAxis
          style={{
            axis: { stroke: 'transparent' },
            tickLabels: { fill: colors.textMuted, fontSize: 10 },
            grid: { stroke: colors.border, strokeDasharray: '4,4' },
          }}
        />
        <VictoryLine
          data={chartData}
          interpolation="monotoneX"
          style={{
            data: { stroke: colors.primary, strokeWidth: 2.5 },
          }}
        />
      </VictoryChart>
    </View>
  );
}
