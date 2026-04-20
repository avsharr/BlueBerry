// Edge Function: detect-patterns
//
// Запускается по расписанию (pg_cron → pg_net → эта функция) или вручную.
// Анализирует данные пользователя и создаёт записи в ai_insights.
//
// Реализованы 3 паттерна MVP:
//   1) Корреляция «много встреч → рост систолического давления»
//   2) Недосып → падение HRV на следующий день
//   3) Статистические аномалии (отклонение >2σ от персональной средней)
//
// Остальные паттерны (медикаменты, понедельники vs пятницы) — TODO.

import { corsHeaders, handleCors } from '../_shared/cors.ts';
import { getUserId, authedClient } from '../_shared/supabase.ts';

interface MetricRow {
  metric_type: string;
  value: number;
  recorded_at: string;
}

interface EventRow {
  start_time: string;
  event_type: string | null;
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function groupBy<T>(arr: T[], key: (x: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const x of arr) {
    const k = key(x);
    const existing = map.get(k) ?? [];
    existing.push(x);
    map.set(k, existing);
  }
  return map;
}

function mean(xs: number[]): number {
  return xs.reduce((s, v) => s + v, 0) / xs.length;
}

function stdev(xs: number[]): number {
  const m = mean(xs);
  const v = mean(xs.map((x) => (x - m) ** 2));
  return Math.sqrt(v);
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const userId = await getUserId(req);
    const supa = authedClient(req);

    const since = new Date();
    since.setDate(since.getDate() - 60);

    const [metricsRes, eventsRes] = await Promise.all([
      supa
        .from('health_metrics')
        .select('metric_type,value,recorded_at')
        .eq('user_id', userId)
        .gte('recorded_at', since.toISOString()),
      supa
        .from('calendar_events')
        .select('start_time,event_type')
        .eq('user_id', userId)
        .gte('start_time', since.toISOString()),
    ]);

    const metrics = (metricsRes.data ?? []) as MetricRow[];
    const events = (eventsRes.data ?? []) as EventRow[];
    const inserts: Array<Record<string, unknown>> = [];

    // ── Паттерн 1: встречи и давление ───
    const sysByDay = new Map<string, number[]>();
    for (const m of metrics) {
      if (m.metric_type !== 'blood_pressure_systolic') continue;
      const k = dayKey(m.recorded_at);
      const arr = sysByDay.get(k) ?? [];
      arr.push(m.value);
      sysByDay.set(k, arr);
    }
    const meetingsByDay = new Map<string, number>();
    for (const e of events) {
      if (e.event_type !== 'meeting') continue;
      const k = dayKey(e.start_time);
      meetingsByDay.set(k, (meetingsByDay.get(k) ?? 0) + 1);
    }
    const highLoadBp: number[] = [];
    const lowLoadBp: number[] = [];
    for (const [day, bps] of sysByDay) {
      const mc = meetingsByDay.get(day) ?? 0;
      const avg = mean(bps);
      if (mc >= 4) highLoadBp.push(avg);
      else if (mc <= 1) lowLoadBp.push(avg);
    }
    if (highLoadBp.length >= 3 && lowLoadBp.length >= 3) {
      const hi = mean(highLoadBp);
      const lo = mean(lowLoadBp);
      const diffPct = ((hi - lo) / lo) * 100;
      if (diffPct >= 5) {
        inserts.push({
          user_id: userId,
          insight_type: 'pattern',
          title: 'Встречи повышают давление',
          body: `В дни с 4+ встречами ваше систолическое давление в среднем на ${diffPct.toFixed(0)}% выше (${hi.toFixed(0)} vs ${lo.toFixed(0)} мм рт. ст.). Попробуйте добавить 5-минутные паузы между встречами.`,
          severity: diffPct >= 10 ? 'warning' : 'info',
          related_metrics: ['blood_pressure_systolic'],
        });
      }
    }

    // ── Паттерн 2: недосып → HRV ───
    const { data: sleep } = await supa
      .from('sleep_records')
      .select('date,total_minutes')
      .eq('user_id', userId)
      .gte('date', since.toISOString().slice(0, 10));

    const hrvByDay = new Map<string, number[]>();
    for (const m of metrics) {
      if (m.metric_type !== 'hrv') continue;
      const k = dayKey(m.recorded_at);
      const arr = hrvByDay.get(k) ?? [];
      arr.push(m.value);
      hrvByDay.set(k, arr);
    }
    const lowSleepHrv: number[] = [];
    const normalSleepHrv: number[] = [];
    for (const s of sleep ?? []) {
      if (!s.total_minutes) continue;
      // HRV на следующий день
      const nextDay = new Date(s.date);
      nextDay.setDate(nextDay.getDate() + 1);
      const k = nextDay.toISOString().slice(0, 10);
      const vals = hrvByDay.get(k);
      if (!vals || vals.length === 0) continue;
      const avg = mean(vals);
      if (s.total_minutes < 360) lowSleepHrv.push(avg);
      else if (s.total_minutes >= 420) normalSleepHrv.push(avg);
    }
    if (lowSleepHrv.length >= 3 && normalSleepHrv.length >= 3) {
      const lo = mean(lowSleepHrv);
      const hi = mean(normalSleepHrv);
      if (hi > lo && (hi - lo) / hi >= 0.1) {
        inserts.push({
          user_id: userId,
          insight_type: 'pattern',
          title: 'Недосып бьёт по восстановлению',
          body: `После ночей <6 часов ВСР в среднем ${lo.toFixed(0)} мс, после нормального сна — ${hi.toFixed(0)} мс. Целитесь в 7–8 часов для восстановления.`,
          severity: 'info',
          related_metrics: ['hrv'],
        });
      }
    }

    // ── Паттерн 3: аномалии (>2σ) ───
    const metricsByType = new Map<string, number[]>();
    for (const m of metrics) {
      const arr = metricsByType.get(m.metric_type) ?? [];
      arr.push(m.value);
      metricsByType.set(m.metric_type, arr);
    }
    for (const [type, values] of metricsByType) {
      if (values.length < 10) continue;
      const m = mean(values);
      const sd = stdev(values);
      if (sd === 0) continue;
      const latest = values[0];
      const z = (latest - m) / sd;
      if (Math.abs(z) >= 2) {
        inserts.push({
          user_id: userId,
          insight_type: 'anomaly',
          title: `Аномальное значение: ${type}`,
          body: `Последний замер (${latest}) отклоняется на ${z.toFixed(1)}σ от вашей персональной нормы (${m.toFixed(1)}). Проверьте, не было ли необычных обстоятельств.`,
          severity: Math.abs(z) >= 3 ? 'critical' : 'warning',
          related_metrics: [type],
          expires_at: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
        });
      }
    }

    if (inserts.length > 0) {
      await supa.from('ai_insights').insert(inserts);
    }

    return new Response(
      JSON.stringify({ inserted: inserts.length }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
