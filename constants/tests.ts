// Валидированные психологические тесты — вопросы и шкалы оценки
// Источники: официальные опросники PHQ-9, GAD-7, PSS-10, PSQI, WHO-5

import type { PsychTestType, TestSeverity } from '@/types';

export interface TestQuestion {
  id: string;
  text: string;
  options: Array<{ label: string; value: number }>;
}

export interface PsychTest {
  type: PsychTestType;
  title: string;
  subtitle: string;
  description: string;
  estimatedMinutes: number;
  questions: TestQuestion[];
  scoring: (answers: Record<string, number>) => {
    score: number;
    severity: TestSeverity;
    interpretation: string;
  };
}

const FREQ_OPTIONS = [
  { label: 'Никогда', value: 0 },
  { label: 'Несколько дней', value: 1 },
  { label: 'Больше половины дней', value: 2 },
  { label: 'Почти каждый день', value: 3 },
];

const PHQ9_QUESTIONS: TestQuestion[] = [
  'Мало интереса или удовольствия от дел',
  'Подавленное настроение, депрессия или безнадёжность',
  'Проблемы со сном — трудно заснуть или слишком много сна',
  'Усталость или отсутствие энергии',
  'Плохой аппетит или переедание',
  'Плохо думаете о себе — чувствуете, что неудачник',
  'Трудно концентрироваться',
  'Движения или речь настолько замедлены, что это заметно окружающим; или наоборот — беспокойство',
  'Мысли о том, что лучше было бы умереть или причинить себе вред',
].map((text, i) => ({ id: `q${i + 1}`, text, options: FREQ_OPTIONS }));

const GAD7_QUESTIONS: TestQuestion[] = [
  'Нервничать, тревожиться или быть на грани',
  'Не мочь остановить или контролировать беспокойство',
  'Слишком много волноваться по разным поводам',
  'Трудно расслабиться',
  'Быть настолько беспокойным, что тяжело усидеть на месте',
  'Легко раздражаться',
  'Испытывать страх, как будто случится что-то ужасное',
].map((text, i) => ({ id: `q${i + 1}`, text, options: FREQ_OPTIONS }));

const PSS_OPTIONS = [
  { label: 'Никогда', value: 0 },
  { label: 'Почти никогда', value: 1 },
  { label: 'Иногда', value: 2 },
  { label: 'Довольно часто', value: 3 },
  { label: 'Очень часто', value: 4 },
];

const PSS_QUESTIONS: TestQuestion[] = [
  { id: 'q1', text: 'Расстраивались из-за чего-то неожиданного', reverse: false },
  { id: 'q2', text: 'Чувствовали, что не можете контролировать важные вещи в жизни', reverse: false },
  { id: 'q3', text: 'Чувствовали нервозность и стресс', reverse: false },
  { id: 'q4', text: 'Уверенно справлялись с личными проблемами', reverse: true },
  { id: 'q5', text: 'Чувствовали, что всё идёт по-вашему', reverse: true },
  { id: 'q6', text: 'Не могли справиться со всеми делами', reverse: false },
  { id: 'q7', text: 'Могли контролировать раздражение', reverse: true },
  { id: 'q8', text: 'Чувствовали, что держите всё под контролем', reverse: true },
  { id: 'q9', text: 'Злились из-за вещей вне вашего контроля', reverse: false },
  { id: 'q10', text: 'Чувствовали, что трудности накапливаются', reverse: false },
].map(({ id, text }) => ({ id, text, options: PSS_OPTIONS }));

const WHO5_OPTIONS = [
  { label: 'Никогда', value: 0 },
  { label: 'Иногда', value: 1 },
  { label: 'Меньше половины времени', value: 2 },
  { label: 'Больше половины времени', value: 3 },
  { label: 'Бóльшую часть времени', value: 4 },
  { label: 'Всё время', value: 5 },
];

const WHO5_QUESTIONS: TestQuestion[] = [
  'Чувствовал(а) себя весёлым(ой) и в хорошем настроении',
  'Чувствовал(а) спокойствие и расслабленность',
  'Чувствовал(а) активность и энергичность',
  'Просыпался(ась) свежим(ей) и отдохнувшим(ей)',
  'Моя повседневная жизнь была наполнена интересным',
].map((text, i) => ({ id: `q${i + 1}`, text, options: WHO5_OPTIONS }));

// PSQI — упрощённая версия; полная требует 19 вопросов с 7 компонентами
const PSQI_OPTIONS = [
  { label: 'Очень хорошо', value: 0 },
  { label: 'Достаточно хорошо', value: 1 },
  { label: 'Достаточно плохо', value: 2 },
  { label: 'Очень плохо', value: 3 },
];

const PSQI_QUESTIONS: TestQuestion[] = [
  'Как вы оцените общее качество сна за прошедший месяц?',
  'Как часто возникали трудности с засыпанием (>30 мин)?',
  'Как часто вы просыпались ночью или рано утром?',
  'Как часто дыхание во сне было затруднено?',
  'Как часто вы чувствовали боль во сне?',
  'Как часто снились кошмары?',
  'Как часто использовали снотворные?',
  'Как часто были проблемы с концентрацией днём из-за сна?',
  'Общий энтузиазм для выполнения дневных задач',
].map((text, i) => ({ id: `q${i + 1}`, text, options: PSQI_OPTIONS }));

function phq9Scoring(answers: Record<string, number>) {
  const score = Object.values(answers).reduce((sum, v) => sum + v, 0);
  let severity: TestSeverity = 'minimal';
  let interpretation = 'Симптомы депрессии минимальны.';
  if (score >= 20) {
    severity = 'severe';
    interpretation = 'Тяжёлая депрессивная симптоматика. Настоятельно рекомендуем обратиться к психиатру или психотерапевту.';
  } else if (score >= 15) {
    severity = 'severe';
    interpretation = 'Умеренно-тяжёлая депрессия. Рекомендуем консультацию специалиста.';
  } else if (score >= 10) {
    severity = 'moderate';
    interpretation = 'Умеренная депрессия. Стоит обсудить с врачом.';
  } else if (score >= 5) {
    severity = 'mild';
    interpretation = 'Лёгкая симптоматика. Наблюдайте за собой, практикуйте само-заботу.';
  }
  return { score, severity, interpretation };
}

function gad7Scoring(answers: Record<string, number>) {
  const score = Object.values(answers).reduce((sum, v) => sum + v, 0);
  let severity: TestSeverity = 'minimal';
  let interpretation = 'Тревожность минимальна.';
  if (score >= 15) {
    severity = 'severe';
    interpretation = 'Выраженная тревожность. Рекомендуем консультацию специалиста.';
  } else if (score >= 10) {
    severity = 'moderate';
    interpretation = 'Умеренная тревожность. Полезны будут техники релаксации и, возможно, консультация.';
  } else if (score >= 5) {
    severity = 'mild';
    interpretation = 'Лёгкая тревожность. Попробуйте дыхательные практики и регулярную физическую активность.';
  }
  return { score, severity, interpretation };
}

function pssScoring(answers: Record<string, number>) {
  const reverseIds = new Set(['q4', 'q5', 'q7', 'q8']);
  const score = Object.entries(answers).reduce((sum, [id, v]) => {
    return sum + (reverseIds.has(id) ? 4 - v : v);
  }, 0);
  let severity: TestSeverity = 'minimal';
  let interpretation = 'Низкий уровень воспринимаемого стресса.';
  if (score >= 27) {
    severity = 'severe';
    interpretation = 'Высокий уровень стресса. Важно снизить нагрузку и освоить техники управления стрессом.';
  } else if (score >= 14) {
    severity = 'moderate';
    interpretation = 'Умеренный стресс. Следите за балансом работы и отдыха.';
  } else if (score >= 7) {
    severity = 'mild';
    interpretation = 'Незначительный стресс в норме.';
  }
  return { score, severity, interpretation };
}

function who5Scoring(answers: Record<string, number>) {
  const raw = Object.values(answers).reduce((sum, v) => sum + v, 0);
  const score = raw * 4; // 0-100
  let severity: TestSeverity = 'minimal';
  let interpretation = 'Высокий уровень благополучия.';
  if (score < 28) {
    severity = 'severe';
    interpretation = 'Низкий уровень благополучия — возможны симптомы депрессии. Рекомендуем PHQ-9 и консультацию.';
  } else if (score < 50) {
    severity = 'moderate';
    interpretation = 'Сниженное благополучие. Обратите внимание на сон, движение и социальные связи.';
  } else if (score < 70) {
    severity = 'mild';
    interpretation = 'Среднее благополучие. Есть, что улучшить.';
  }
  return { score, severity, interpretation };
}

function psqiScoring(answers: Record<string, number>) {
  const score = Object.values(answers).reduce((sum, v) => sum + v, 0);
  let severity: TestSeverity = 'minimal';
  let interpretation = 'Качество сна хорошее.';
  if (score >= 18) {
    severity = 'severe';
    interpretation = 'Серьёзные проблемы со сном. Рекомендуем обратиться к сомнологу.';
  } else if (score >= 11) {
    severity = 'moderate';
    interpretation = 'Умеренные проблемы со сном. Поработайте над гигиеной сна.';
  } else if (score >= 5) {
    severity = 'mild';
    interpretation = 'Лёгкие нарушения сна.';
  }
  return { score, severity, interpretation };
}

export const TESTS: Record<PsychTestType, PsychTest> = {
  PHQ9: {
    type: 'PHQ9',
    title: 'PHQ-9',
    subtitle: 'Скрининг депрессии',
    description:
      'За последние 2 недели, как часто вас беспокоили следующие проблемы?',
    estimatedMinutes: 3,
    questions: PHQ9_QUESTIONS,
    scoring: phq9Scoring,
  },
  GAD7: {
    type: 'GAD7',
    title: 'GAD-7',
    subtitle: 'Скрининг тревожности',
    description:
      'За последние 2 недели, как часто вас беспокоили следующие проблемы?',
    estimatedMinutes: 2,
    questions: GAD7_QUESTIONS,
    scoring: gad7Scoring,
  },
  PSS: {
    type: 'PSS',
    title: 'PSS-10',
    subtitle: 'Воспринимаемый стресс',
    description:
      'За последний месяц, как часто вы…',
    estimatedMinutes: 3,
    questions: PSS_QUESTIONS,
    scoring: pssScoring,
  },
  PSQI: {
    type: 'PSQI',
    title: 'PSQI',
    subtitle: 'Качество сна',
    description:
      'Оцените ваш сон за последний месяц.',
    estimatedMinutes: 3,
    questions: PSQI_QUESTIONS,
    scoring: psqiScoring,
  },
  WHO5: {
    type: 'WHO5',
    title: 'WHO-5',
    subtitle: 'Индекс благополучия',
    description:
      'За последние 2 недели, как часто вы…',
    estimatedMinutes: 1,
    questions: WHO5_QUESTIONS,
    scoring: who5Scoring,
  },
};
