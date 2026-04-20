// Рассчитывает индекс здоровья на основе закэшированных данных.

import { useMemo } from 'react';
import {
  useRecentMetrics,
  useRecentSleep,
  useLatestStressTest,
} from './useHealthData';
import { calculateHealthScore } from '@/lib/health-score';
import type { HealthScoreBreakdown } from '@/types';

export function useHealthScore(): {
  data: HealthScoreBreakdown | null;
  loading: boolean;
} {
  const metrics = useRecentMetrics(30);
  const sleep = useRecentSleep(7);
  const stress = useLatestStressTest();

  const loading =
    metrics.isPending || sleep.isPending || stress.isPending;

  const data = useMemo<HealthScoreBreakdown | null>(() => {
    if (loading) return null;
    return calculateHealthScore({
      recentMetrics: metrics.data ?? [],
      recentSleep: sleep.data ?? [],
      latestStressTest: stress.data ?? null,
    });
  }, [loading, metrics.data, sleep.data, stress.data]);

  return { data, loading };
}
