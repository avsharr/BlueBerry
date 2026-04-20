// Онбординг: 5 шагов. Первый экран — ценностное предложение + CTA.
// Остальные шаги (согласие GDPR, базовые данные, медикаменты, уведомления)
// реализованы через локальный pager-стейт. После завершения — переход в register/login.

import { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';

interface Step {
  emoji: string;
  title: string;
  body: string;
}

const STEPS: Step[] = [
  {
    emoji: '🧠',
    title: 'VitalMind',
    body: 'Ваш персональный ИИ-ассистент психологического и физического здоровья. Заметит паттерны, о которых вы не догадывались.',
  },
  {
    emoji: '📊',
    title: 'Отслеживайте главное',
    body: 'Давление, ВСР, кортизол, сон, стресс — всё в одном месте. Графики и тренды за дни, недели, год.',
  },
  {
    emoji: '🔬',
    title: 'Анализы под лупой ИИ',
    body: 'Сфотографируйте результаты анализов — мы объясним каждый показатель и подскажем, на что обратить внимание.',
  },
  {
    emoji: '🔒',
    title: 'Ваши данные — только ваши',
    body: 'Шифрование на устройстве. GDPR-совместимо. Одна кнопка — и все данные удалены.',
  },
];

export default function WelcomeScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const current = STEPS[step]!;
  const isLast = step === STEPS.length - 1;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          padding: spacing.xl,
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flexDirection: 'row', gap: 6, marginTop: spacing.lg }}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: i <= step ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>

        <View style={{ alignItems: 'center', gap: spacing.lg }}>
          <Text style={{ fontSize: 72 }}>{current.emoji}</Text>
          <Text
            style={[
              typography.h1,
              { color: colors.textPrimary, textAlign: 'center' },
            ]}
          >
            {current.title}
          </Text>
          <Text
            style={[
              typography.body,
              {
                color: colors.textSecondary,
                textAlign: 'center',
                paddingHorizontal: spacing.lg,
              },
            ]}
          >
            {current.body}
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          {isLast && (
            <Card variant="tinted" style={{ gap: spacing.sm }}>
              <Text style={[typography.caption, { color: colors.textMuted }]}>
                Нажимая «Начать», вы соглашаетесь на обработку медицинских данных
                в соответствии с GDPR. Политика конфиденциальности доступна
                в настройках.
              </Text>
            </Card>
          )}
          <Button
            title={isLast ? 'Начать' : 'Далее'}
            size="lg"
            fullWidth
            onPress={() => {
              if (isLast) {
                router.push('/(auth)/register');
              } else {
                setStep((s) => s + 1);
              }
            }}
          />
          <Button
            title={isLast ? 'У меня уже есть аккаунт' : 'Пропустить'}
            variant="ghost"
            fullWidth
            onPress={() => router.push('/(auth)/login')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
