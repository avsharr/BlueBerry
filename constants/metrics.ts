// Метаданные по метрикам — единицы, диапазоны нормы, отображение

import type { MetricType } from '@/types';

export interface MetricMeta {
  key: MetricType;
  label: string;
  shortLabel: string;
  unit: string;
  normalMin: number;
  normalMax: number;
  // Опасные значения — за ними включаем оранжевую/красную зону
  warnMin?: number;
  warnMax?: number;
  icon: string; // эмодзи до внедрения полной иконки
  description: string;
}

export const METRICS: Record<MetricType, MetricMeta> = {
  blood_pressure_systolic: {
    key: 'blood_pressure_systolic',
    label: 'Верхнее давление',
    shortLabel: 'Давление ↑',
    unit: 'мм рт. ст.',
    normalMin: 100,
    normalMax: 130,
    warnMin: 90,
    warnMax: 140,
    icon: '❤️',
    description: 'Систолическое артериальное давление',
  },
  blood_pressure_diastolic: {
    key: 'blood_pressure_diastolic',
    label: 'Нижнее давление',
    shortLabel: 'Давление ↓',
    unit: 'мм рт. ст.',
    normalMin: 60,
    normalMax: 85,
    warnMin: 55,
    warnMax: 90,
    icon: '❤️',
    description: 'Диастолическое артериальное давление',
  },
  cortisol: {
    key: 'cortisol',
    label: 'Кортизол',
    shortLabel: 'Кортизол',
    unit: 'нмоль/л',
    normalMin: 140,
    normalMax: 690,
    icon: '⚡',
    description: 'Гормон стресса (утренний уровень)',
  },
  hrv: {
    key: 'hrv',
    label: 'ВСР',
    shortLabel: 'ВСР',
    unit: 'мс',
    normalMin: 40,
    normalMax: 100,
    warnMin: 20,
    icon: '💓',
    description: 'Вариабельность сердечного ритма',
  },
  heart_rate: {
    key: 'heart_rate',
    label: 'ЧСС покоя',
    shortLabel: 'ЧСС',
    unit: 'уд/мин',
    normalMin: 55,
    normalMax: 80,
    warnMax: 100,
    icon: '❤️',
    description: 'Частота пульса в покое',
  },
  weight: {
    key: 'weight',
    label: 'Вес',
    shortLabel: 'Вес',
    unit: 'кг',
    normalMin: 0,
    normalMax: 1000,
    icon: '⚖️',
    description: 'Текущий вес',
  },
  glucose: {
    key: 'glucose',
    label: 'Глюкоза',
    shortLabel: 'Глюкоза',
    unit: 'ммоль/л',
    normalMin: 3.3,
    normalMax: 5.5,
    warnMax: 7.0,
    icon: '🩸',
    description: 'Глюкоза в крови натощак',
  },
  temperature: {
    key: 'temperature',
    label: 'Температура',
    shortLabel: 'Темп.',
    unit: '°C',
    normalMin: 36.2,
    normalMax: 37.0,
    warnMax: 37.5,
    icon: '🌡️',
    description: 'Температура тела',
  },
  spo2: {
    key: 'spo2',
    label: 'SpO₂',
    shortLabel: 'SpO₂',
    unit: '%',
    normalMin: 95,
    normalMax: 100,
    warnMin: 92,
    icon: '🫁',
    description: 'Сатурация кислорода',
  },
  steps: {
    key: 'steps',
    label: 'Шаги',
    shortLabel: 'Шаги',
    unit: 'шагов',
    normalMin: 7000,
    normalMax: 15000,
    icon: '👟',
    description: 'Количество шагов за день',
  },
};

export function getMetricZone(
  type: MetricType,
  value: number,
): 'normal' | 'warn' | 'critical' {
  const meta = METRICS[type];
  if (!meta) return 'normal';
  const { normalMin, normalMax, warnMin, warnMax } = meta;
  if (value >= normalMin && value <= normalMax) return 'normal';
  const inWarn =
    (warnMin === undefined || value >= warnMin) &&
    (warnMax === undefined || value <= warnMax);
  return inWarn ? 'warn' : 'critical';
}
