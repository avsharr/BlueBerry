// Агрегации по массиву HealthMetric.

import type { HealthMetric, MetricType, TrendPoint } from '@/types';
import { daysAgo } from './date';

export function latestValue(
  metrics: HealthMetric[],
  type: MetricType,
): number | null {
  const filtered = metrics
    .filter((m) => m.metric_type === type)
    .sort(
      (a, b) =>
        new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
    );
  return filtered[0]?.value ?? null;
}

export function averageOverDays(
  metrics: HealthMetric[],
  type: MetricType,
  days: number,
): number | null {
  const cutoff = daysAgo(days).getTime();
  const values = metrics
    .filter(
      (m) =>
        m.metric_type === type && new Date(m.recorded_at).getTime() >= cutoff,
    )
    .map((m) => m.value);
  if (values.length === 0) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

/**
 * Процентное изменение среднего за последние 7 дней относительно
 * предыдущих 7 дней. null — если данных недостаточно.
 */
export function weeklyTrendPct(
  metrics: HealthMetric[],
  type: MetricType,
): number | null {
  const now = Date.now();
  const dayMs = 86_400_000;
  const last7: number[] = [];
  const prev7: number[] = [];
  for (const m of metrics) {
    if (m.metric_type !== type) continue;
    const age = now - new Date(m.recorded_at).getTime();
    const daysOld = age / dayMs;
    if (daysOld <= 7) last7.push(m.value);
    else if (daysOld <= 14) prev7.push(m.value);
  }
  if (last7.length === 0 || prev7.length === 0) return null;
  const avgLast = last7.reduce((s, v) => s + v, 0) / last7.length;
  const avgPrev = prev7.reduce((s, v) => s + v, 0) / prev7.length;
  if (avgPrev === 0) return null;
  return ((avgLast - avgPrev) / avgPrev) * 100;
}

export function toTrendPoints(
  metrics: HealthMetric[],
  type: MetricType,
): TrendPoint[] {
  return metrics
    .filter((m) => m.metric_type === type)
    .sort(
      (a, b) =>
        new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime(),
    )
    .map((m) => ({ date: m.recorded_at, value: m.value }));
}
