// Экран Данные — графики метрик по периодам.

import { useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { TrendLine } from '@/components/charts/TrendLine';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';
import { METRICS } from '@/constants/metrics';
import { useRecentMetrics } from '@/hooks/useHealthData';
import { toTrendPoints } from '@/lib/metric-aggregation';
import type { MetricType } from '@/types';

const PERIODS = [
  { key: 7, label: '7 дней' },
  { key: 30, label: '30 дней' },
  { key: 90, label: '90 дней' },
  { key: 365, label: 'Год' },
] as const;

const DISPLAYED: MetricType[] = [
  'blood_pressure_systolic',
  'cortisol',
  'hrv',
  'heart_rate',
];

export default function DataScreen() {
  const colors = useThemeColors();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['key']>(30);
  const { data = [] } = useRecentMetrics(period);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          gap: spacing.lg,
          paddingBottom: 100,
        }}
      >
        <Text style={[typography.h1, { color: colors.textPrimary }]}>Данные</Text>

        {/* Period selector */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.card,
            borderRadius: radius.full,
            padding: 4,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          {PERIODS.map((p) => {
            const active = p.key === period;
            return (
              <Pressable
                key={p.key}
                onPress={() => setPeriod(p.key)}
                style={{
                  flex: 1,
                  paddingVertical: spacing.sm,
                  alignItems: 'center',
                  backgroundColor: active ? colors.primary : 'transparent',
                  borderRadius: radius.full,
                }}
              >
                <Text
                  style={[
                    typography.label,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {DISPLAYED.map((type) => {
          const meta = METRICS[type];
          const points = toTrendPoints(data, type);
          return (
            <Card key={type} padding="lg" style={{ gap: spacing.md }}>
              <View>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  {meta.icon} {meta.label}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  Норма: {meta.normalMin}–{meta.normalMax} {meta.unit}
                </Text>
              </View>
              {points.length === 0 ? (
                <View
                  style={{
                    paddingVertical: spacing.xxl,
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    Нет данных за выбранный период
                  </Text>
                </View>
              ) : (
                <TrendLine
                  data={points}
                  normalMin={meta.normalMin}
                  normalMax={meta.normalMax}
                />
              )}
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
