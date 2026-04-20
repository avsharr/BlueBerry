// Алгоритм индекса здоровья 0–100.
//
// Веса компонентов:
//   Сон            30%
//   ВСР            25%
//   Давление       25%
//   Стресс-тесты   20%
//
// Вход — снимок агрегированных данных за последние 7–14 дней.

import type {
  HealthMetric,
  SleepRecord,
  TestResult,
  HealthScoreBreakdown,
} from '@/types';

interface HealthScoreInput {
  recentSleep: SleepRecord[]; // последние 7 дней
  recentMetrics: HealthMetric[]; // последние 30 дней
  latestStressTest: TestResult | null;
  hrvBaseline?: number; // персональная базовая линия, если известна
}

const WEIGHTS = {
  sleep: 0.3,
  hrv: 0.25,
  bp: 0.25,
  stress: 0.2,
} as const;

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

function scoreSleep(sleep: SleepRecord[]): number {
  const minutes = sleep
    .map((r) => r.total_minutes)
    .filter((m): m is number => m !== null && m > 0);
  const avg = average(minutes);
  if (avg === null) return 50; // нет данных — нейтрально
  const hours = avg / 60;
  // 8 часов = 100, линейное снижение в обе стороны
  const distance = Math.abs(hours - 8);
  return clamp(100 - distance * 15);
}

function scoreHrv(metrics: HealthMetric[], baseline?: number): number {
  const values = metrics
    .filter((m) => m.metric_type === 'hrv')
    .map((m) => m.value);
  const avg = average(values);
  if (avg === null) return 50;
  if (baseline && baseline > 0) {
    // нормализуем относительно персональной базы: 100% = 100 баллов
    const ratio = avg / baseline;
    return clamp(ratio * 100);
  }
  // Без базы: считаем универсально, 60 мс ≈ 100 баллов
  return clamp((avg / 60) * 100);
}

function scoreBloodPressure(metrics: HealthMetric[]): number {
  const sys = metrics
    .filter((m) => m.metric_type === 'blood_pressure_systolic')
    .map((m) => m.value);
  const dia = metrics
    .filter((m) => m.metric_type === 'blood_pressure_diastolic')
    .map((m) => m.value);
  const avgSys = average(sys);
  const avgDia = average(dia);
  if (avgSys === null && avgDia === null) return 50;
  // Идеал: 120/80. Штраф за отклонение.
  const sysDelta = avgSys !== null ? Math.abs(avgSys - 120) : 0;
  const diaDelta = avgDia !== null ? Math.abs(avgDia - 80) : 0;
  const penalty = sysDelta * 1.5 + diaDelta * 1.5;
  return clamp(100 - penalty);
}

function scoreStress(test: TestResult | null): number {
  if (!test) return 50;
  // Маппинг severity к баллам — чем тяжелее, тем ниже
  switch (test.severity) {
    case 'minimal':
      return 100;
    case 'mild':
      return 75;
    case 'moderate':
      return 45;
    case 'severe':
      return 15;
    default:
      return 50;
  }
}

export function calculateHealthScore(
  input: HealthScoreInput,
): HealthScoreBreakdown {
  const sleep = scoreSleep(input.recentSleep);
  const hrv = scoreHrv(input.recentMetrics, input.hrvBaseline);
  const bloodPressure = scoreBloodPressure(input.recentMetrics);
  const stress = scoreStress(input.latestStressTest);

  const total = Math.round(
    sleep * WEIGHTS.sleep +
      hrv * WEIGHTS.hrv +
      bloodPressure * WEIGHTS.bp +
      stress * WEIGHTS.stress,
  );

  return {
    total: clamp(total),
    sleep: Math.round(sleep),
    hrv: Math.round(hrv),
    bloodPressure: Math.round(bloodPressure),
    stress: Math.round(stress),
  };
}

export function healthScoreLabel(score: number): {
  label: string;
  color: 'teal' | 'amber' | 'coral';
} {
  if (score >= 80) return { label: 'Отличное', color: 'teal' };
  if (score >= 60) return { label: 'Хорошее', color: 'teal' };
  if (score >= 40) return { label: 'Требует внимания', color: 'amber' };
  return { label: 'Нужны изменения', color: 'coral' };
}
