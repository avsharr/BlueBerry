// Собирает компактный снимок данных здоровья пользователя для передачи в system prompt Claude.

import { type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

export interface HealthContext {
  profile: Record<string, unknown> | null;
  recentMetricsSummary: string;
  sleepSummary: string;
  medications: string;
  recentTests: string;
  upcomingEvents: string;
  patterns: string;
}

function daysAgoISO(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

export async function buildHealthContext(
  supabase: SupabaseClient,
  userId: string,
): Promise<HealthContext> {
  const [
    profileRes,
    metricsRes,
    sleepRes,
    medsRes,
    testsRes,
    eventsRes,
    insightsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase
      .from('health_metrics')
      .select('metric_type,value,unit,recorded_at')
      .eq('user_id', userId)
      .gte('recorded_at', daysAgoISO(30))
      .order('recorded_at', { ascending: false })
      .limit(200),
    supabase
      .from('sleep_records')
      .select('date,total_minutes,sleep_score')
      .eq('user_id', userId)
      .gte('date', daysAgoISO(14).slice(0, 10))
      .order('date', { ascending: false }),
    supabase
      .from('medications')
      .select('name,dosage,frequency')
      .eq('user_id', userId)
      .eq('active', true),
    supabase
      .from('test_results')
      .select('test_type,score,severity,taken_at')
      .eq('user_id', userId)
      .order('taken_at', { ascending: false })
      .limit(5),
    supabase
      .from('calendar_events')
      .select('title,event_type,start_time')
      .eq('user_id', userId)
      .gte('start_time', new Date().toISOString())
      .lte('start_time', daysAgoISO(-7))
      .order('start_time')
      .limit(20),
    supabase
      .from('ai_insights')
      .select('title,body,insight_type')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const metricsByType: Record<string, number[]> = {};
  for (const m of metricsRes.data ?? []) {
    (metricsByType[m.metric_type] ??= []).push(Number(m.value));
  }
  const metricsLines = Object.entries(metricsByType).map(([type, vals]) => {
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    const last = vals[0];
    return `- ${type}: последнее ${last}, среднее за 30д ${avg.toFixed(1)} (n=${vals.length})`;
  });

  const sleepVals = (sleepRes.data ?? [])
    .map((s) => s.total_minutes)
    .filter((v): v is number => typeof v === 'number');
  const avgSleepH =
    sleepVals.length > 0
      ? sleepVals.reduce((s, v) => s + v, 0) / sleepVals.length / 60
      : null;

  return {
    profile: profileRes.data ?? null,
    recentMetricsSummary:
      metricsLines.join('\n') || 'Нет недавних метрик',
    sleepSummary:
      avgSleepH !== null
        ? `Средний сон за 14д: ${avgSleepH.toFixed(1)} ч, n=${sleepVals.length}`
        : 'Нет данных о сне',
    medications:
      (medsRes.data ?? [])
        .map((m) => `- ${m.name} ${m.dosage ?? ''} (${m.frequency ?? ''})`)
        .join('\n') || 'Не принимает',
    recentTests:
      (testsRes.data ?? [])
        .map(
          (t) =>
            `- ${t.test_type}: ${t.score} (${t.severity}) от ${new Date(t.taken_at).toISOString().slice(0, 10)}`,
        )
        .join('\n') || 'Тесты не проходил',
    upcomingEvents:
      (eventsRes.data ?? [])
        .map(
          (e) =>
            `- ${new Date(e.start_time).toISOString().slice(0, 16)} ${e.event_type ?? ''}: ${e.title}`,
        )
        .join('\n') || 'Календарь пуст',
    patterns:
      (insightsRes.data ?? [])
        .map((i) => `- [${i.insight_type}] ${i.title}: ${i.body}`)
        .join('\n') || 'Паттернов пока не обнаружено',
  };
}

export function buildSystemPrompt(ctx: HealthContext): string {
  return `You are VitalMind AI, a personal health assistant. You have access to the user's health data:

USER PROFILE: ${JSON.stringify(ctx.profile ?? {})}
RECENT METRICS (last 30 days):
${ctx.recentMetricsSummary}

SLEEP DATA (last 14 days):
${ctx.sleepSummary}

MEDICATIONS:
${ctx.medications}

RECENT TEST RESULTS:
${ctx.recentTests}

CALENDAR (next 7 days):
${ctx.upcomingEvents}

DETECTED PATTERNS:
${ctx.patterns}

Your role:
- Analyze correlations between lifestyle and biomarkers
- Notice patterns (e.g., "On days with 4+ meetings, cortisol rises 34%")
- Suggest actionable recommendations
- Help plan the day/week with health in mind
- Recommend which type of doctor to consult when needed
- Never diagnose. Always clarify you're an AI assistant, not a doctor.
- Respond in the same language the user writes in.
- Be warm, specific, and evidence-based.`;
}
