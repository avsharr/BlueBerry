// Кэш метрик здоровья и операции с ними.
// Heavy data fetching отдаём React Query — здесь только мутации и оптимистичные
// обновления.

import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { HealthMetric, MetricType, MetricSource } from '@/types';

interface LogMetricInput {
  userId: string;
  metricType: MetricType;
  value: number;
  unit: string;
  recordedAt?: Date;
  source?: MetricSource;
  notes?: string;
}

interface MetricsState {
  logMetric: (input: LogMetricInput) => Promise<HealthMetric>;
  deleteMetric: (id: string) => Promise<void>;
}

export const useMetricsStore = create<MetricsState>(() => ({
  logMetric: async (input) => {
    const payload = {
      user_id: input.userId,
      metric_type: input.metricType,
      value: input.value,
      unit: input.unit,
      recorded_at: (input.recordedAt ?? new Date()).toISOString(),
      source: input.source ?? 'manual',
      notes: input.notes ?? null,
    };
    const { data, error } = await supabase
      .from('health_metrics')
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    return data as HealthMetric;
  },

  deleteMetric: async (id) => {
    const { error } = await supabase.from('health_metrics').delete().eq('id', id);
    if (error) throw error;
  },
}));
