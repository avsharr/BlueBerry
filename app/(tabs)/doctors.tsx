// Запись к врачам. MVP — статичный каталог со ссылкой на внешний сервис.
// Позже заменить на прямую интеграцию (DocDoc/Zocdoc API).

import { ScrollView, View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';

interface Specialist {
  emoji: string;
  title: string;
  description: string;
  searchUrl: string;
}

// URL — ссылки на агрегатор. Замените на нужный сервис для вашей географии.
const SPECIALISTS: Specialist[] = [
  {
    emoji: '❤️',
    title: 'Терапевт',
    description: 'Первичный приём, направления на анализы',
    searchUrl: 'https://docdoc.ru/search/?query=терапевт',
  },
  {
    emoji: '🧠',
    title: 'Невролог',
    description: 'Головные боли, ВСР, сон',
    searchUrl: 'https://docdoc.ru/search/?query=невролог',
  },
  {
    emoji: '🧬',
    title: 'Эндокринолог',
    description: 'Гормоны, кортизол, щитовидка',
    searchUrl: 'https://docdoc.ru/search/?query=эндокринолог',
  },
  {
    emoji: '💭',
    title: 'Психотерапевт',
    description: 'Тревожность, депрессия, стресс',
    searchUrl: 'https://docdoc.ru/search/?query=психотерапевт',
  },
  {
    emoji: '🩺',
    title: 'Кардиолог',
    description: 'Давление, ЧСС, ЭКГ',
    searchUrl: 'https://docdoc.ru/search/?query=кардиолог',
  },
  {
    emoji: '😴',
    title: 'Сомнолог',
    description: 'Проблемы со сном, апноэ',
    searchUrl: 'https://docdoc.ru/search/?query=сомнолог',
  },
];

export default function DoctorsScreen() {
  const colors = useThemeColors();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          gap: spacing.lg,
          paddingBottom: 100,
        }}
      >
        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            Запись к врачам
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Выберите специалиста. ИИ-ассистент может порекомендовать нужный тип врача
            на основе ваших данных.
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          {SPECIALISTS.map((s) => (
            <Pressable
              key={s.title}
              onPress={() => WebBrowser.openBrowserAsync(s.searchUrl)}
            >
              <Card
                padding="lg"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.lg,
                }}
              >
                <Text style={{ fontSize: 36 }}>{s.emoji}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text
                    style={[typography.bodyBold, { color: colors.textPrimary }]}
                  >
                    {s.title}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {s.description}
                  </Text>
                </View>
                <Text style={{ fontSize: 20, color: colors.primary }}>→</Text>
              </Card>
            </Pressable>
          ))}
        </View>

        <Card variant="tinted" style={{ gap: spacing.md }}>
          <Text style={[typography.bodyBold, { color: colors.primary }]}>
            💡 Совет
          </Text>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            Не уверены, к кому обратиться? Спросите ИИ-ассистента — он
            проанализирует ваши показатели и симптомы.
          </Text>
          <Button
            title="Спросить ИИ"
            variant="primary"
            onPress={() => router.push('/(tabs)/ai')}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
