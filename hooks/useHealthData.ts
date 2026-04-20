// Все серверные запросы health-данных через React Query.

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/stores/userStore';
import { daysAgo } from '@/lib/date';
import type {
  HealthMetric,
  SleepRecord,
  TestResult,
  CalendarEvent,
  AIInsight,
  Medication,
} from '@/types';

export function useRecentMetrics(days = 30) {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['metrics', userId, days],
    enabled: Boolean(userId),
    queryFn: async (): Promise<HealthMetric[]> => {
      const { data, error } = await supabase
        .from('health_metrics')
        .select('*')
        .gte('recorded_at', daysAgo(days).toISOString())
        .order('recorded_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as HealthMetric[];
    },
  });
}

export function useRecentSleep(days = 14) {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['sleep', userId, days],
    enabled: Boolean(userId),
    queryFn: async (): Promise<SleepRecord[]> => {
      const { data, error } = await supabase
        .from('sleep_records')
        .select('*')
        .gte('date', daysAgo(days).toISOString().split('T')[0])
        .order('date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as SleepRecord[];
    },
  });
}

export function useLatestStressTest() {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['latest-stress-test', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<TestResult | null> => {
      const { data, error } = await supabase
        .from('test_results')
        .select('*')
        .in('test_type', ['PHQ9', 'GAD7', 'PSS'])
        .order('taken_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data as TestResult | null;
    },
  });
}

export function useUpcomingEvents(limit = 3) {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['events', userId, limit],
    enabled: Boolean(userId),
    queryFn: async (): Promise<CalendarEvent[]> => {
      const { data, error } = await supabase
        .from('calendar_events')
        .select('*')
        .gte('start_time', new Date().toISOString())
        .order('start_time', { ascending: true })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as CalendarEvent[];
    },
  });
}

export function useActiveInsights() {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['insights', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<AIInsight[]> => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('ai_insights')
        .select('*')
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .eq('action_taken', false)
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as AIInsight[];
    },
  });
}

export function useMedications() {
  const userId = useUserStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['medications', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<Medication[]> => {
      const { data, error } = await supabase
        .from('medications')
        .select('*')
        .eq('active', true)
        .order('name');
      if (error) throw error;
      return (data ?? []) as Medication[];
    },
  });
}
