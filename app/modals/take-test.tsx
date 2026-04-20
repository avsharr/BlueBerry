// Пошаговый квиз для психологических тестов (PHQ-9, GAD-7, PSS, PSQI, WHO-5).

import { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';
import { TESTS } from '@/constants/tests';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/stores/userStore';
import type { PsychTestType } from '@/types';

const PICKER_ORDER: PsychTestType[] = ['PHQ9', 'GAD7', 'PSS', 'PSQI', 'WHO5'];

export default function TakeTestScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const session = useUserStore((s) => s.session);
  const params = useLocalSearchParams<{ type?: string }>();

  const initialType = PICKER_ORDER.includes(params.type as PsychTestType)
    ? (params.type as PsychTestType)
    : null;

  const [selectedType, setSelectedType] = useState<PsychTestType | null>(
    initialType,
  );
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIdx, setQuestionIdx] = useState(0);
  const [saved, setSaved] = useState<null | ReturnType<
    ReturnType<typeof testOrNoop>
  >>(null);

  const test = selectedType ? TESTS[selectedType] : null;

  function reset() {
    setSelectedType(null);
    setAnswers({});
    setQuestionIdx(0);
    setSaved(null);
  }

  async function finish(type: PsychTestType, final: Record<string, number>) {
    if (!session) return;
    const { score, severity, interpretation } = TESTS[type].scoring(final);
    setSaved({ score, severity, interpretation });
    try {
      await supabase.from('test_results').insert({
        user_id: session.user.id,
        test_type: type,
        answers: final,
        score,
        severity,
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('[test_results]', err);
    }
  }

  function handleAnswer(optionValue: number) {
    if (!test) return;
    const q = test.questions[questionIdx];
    if (!q) return;
    const next = { ...answers, [q.id]: optionValue };
    setAnswers(next);
    if (questionIdx < test.questions.length - 1) {
      setQuestionIdx((i) => i + 1);
    } else {
      void finish(test.type, next);
    }
  }

  // Экран выбора теста
  if (!selectedType) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              Психологический тест
            </Text>
            <Pressable onPress={() => router.back()}>
              <Text style={[typography.body, { color: colors.primary }]}>
                Закрыть
              </Text>
            </Pressable>
          </View>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Выберите валидированный опросник. Результаты сохраняются в вашей истории.
          </Text>

          {PICKER_ORDER.map((t) => {
            const meta = TESTS[t];
            return (
              <Pressable key={t} onPress={() => setSelectedType(t)}>
                <Card
                  padding="lg"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                  }}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text
                      style={[
                        typography.bodyBold,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {meta.title} — {meta.subtitle}
                    </Text>
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {meta.questions.length} вопросов ·{' '}
                      {meta.estimatedMinutes} мин
                    </Text>
                  </View>
                  <Text style={{ fontSize: 20, color: colors.primary }}>→</Text>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Экран результата
  if (saved && test) {
    const severityTone =
      saved.severity === 'severe'
        ? 'coral'
        : saved.severity === 'moderate'
          ? 'amber'
          : saved.severity === 'mild'
            ? 'amber'
            : 'teal';
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
          <View style={{ alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xxl }}>
            <Text style={{ fontSize: 64 }}>📊</Text>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              {saved.score}
            </Text>
            <Badge label={labelForSeverity(saved.severity)} tone={severityTone} />
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {test.title}
            </Text>
          </View>

          <Card variant="tinted" style={{ gap: spacing.sm }}>
            <Text style={[typography.bodyBold, { color: colors.primary }]}>
              Что это значит
            </Text>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {saved.interpretation}
            </Text>
          </Card>

          <Card variant="tinted" tint={colors.amberLight}>
            <Text style={[typography.caption, { color: colors.textSecondary }]}>
              Это не диагноз. Если результат вас тревожит — обратитесь к
              специалисту (психотерапевту или психиатру).
            </Text>
          </Card>

          <Button title="Пройти другой тест" variant="secondary" onPress={reset} />
          <Button title="Готово" onPress={() => router.back()} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Экран вопроса
  if (!test) return null;
  const q = test.questions[questionIdx]!;
  const progress = (questionIdx + 1) / test.questions.length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.xl }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Pressable
            onPress={() => {
              if (questionIdx === 0) reset();
              else setQuestionIdx((i) => i - 1);
            }}
          >
            <Text style={[typography.body, { color: colors.primary }]}>
              ← Назад
            </Text>
          </Pressable>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {questionIdx + 1} / {test.questions.length}
          </Text>
          <Pressable
            onPress={() => {
              Alert.alert('Прервать тест?', 'Ответы не сохранятся.', [
                { text: 'Продолжить', style: 'cancel' },
                { text: 'Прервать', style: 'destructive', onPress: router.back },
              ]);
            }}
          >
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              ✕
            </Text>
          </Pressable>
        </View>

        {/* Progress */}
        <View
          style={{
            height: 4,
            backgroundColor: colors.border,
            borderRadius: radius.full,
          }}
        >
          <View
            style={{
              width: `${progress * 100}%`,
              height: '100%',
              backgroundColor: colors.primary,
              borderRadius: radius.full,
            }}
          />
        </View>

        <View style={{ gap: spacing.md }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {test.description}
          </Text>
          <Text style={[typography.h2, { color: colors.textPrimary }]}>
            {q.text}
          </Text>
        </View>

        <View style={{ gap: spacing.sm }}>
          {q.options.map((opt) => (
            <Pressable key={opt.value} onPress={() => handleAnswer(opt.value)}>
              <Card padding="lg">
                <Text
                  style={[typography.body, { color: colors.textPrimary }]}
                >
                  {opt.label}
                </Text>
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function labelForSeverity(s: string): string {
  switch (s) {
    case 'minimal':
      return 'Минимальные проявления';
    case 'mild':
      return 'Лёгкие проявления';
    case 'moderate':
      return 'Умеренные проявления';
    case 'severe':
      return 'Выраженные проявления';
    default:
      return s;
  }
}

// Хелпер для типизации saved — возвращает структуру как scoring
function testOrNoop() {
  return () => ({ score: 0, severity: 'minimal' as const, interpretation: '' });
}
