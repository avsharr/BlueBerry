// Профиль + настройки + GDPR-управление данными.

import { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';
import { useUserStore } from '@/stores/userStore';
import { supabase } from '@/lib/supabase';
import { wipeMasterKey } from '@/lib/crypto';

export default function ProfileScreen() {
  const colors = useThemeColors();
  const profile = useUserStore((s) => s.profile);
  const signOut = useUserStore((s) => s.signOut);
  const session = useUserStore((s) => s.session);
  const [exporting, setExporting] = useState(false);

  async function handleDeleteAll() {
    Alert.alert(
      'Удалить все данные?',
      'Это удалит ваш аккаунт и все медицинские данные безвозвратно. Восстановить их будет невозможно.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              // RLS + CASCADE удалит все связанные записи.
              // Удаление из auth.users требует service_role — вызываем Edge Function.
              const url = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`;
              const { data } = await supabase.auth.getSession();
              await fetch(url, {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${data.session?.access_token}`,
                },
              });
              await wipeMasterKey();
              await signOut();
            } catch (err) {
              Alert.alert(
                'Ошибка',
                err instanceof Error ? err.message : 'Попробуйте позже',
              );
            }
          },
        },
      ],
    );
  }

  async function handleExport() {
    if (!session) return;
    setExporting(true);
    try {
      const userId = session.user.id;
      const tables = [
        'profiles',
        'health_metrics',
        'sleep_records',
        'medications',
        'calendar_events',
        'lab_documents',
        'test_results',
        'ai_conversations',
        'ai_insights',
      ];
      const bundle: Record<string, unknown> = {
        exported_at: new Date().toISOString(),
      };
      for (const t of tables) {
        const { data } = await supabase
          .from(t)
          .select('*')
          .eq(t === 'profiles' ? 'id' : 'user_id', userId);
        bundle[t] = data ?? [];
      }
      if (Platform.OS === 'web') {
        // eslint-disable-next-line no-console
        console.log('[export]', bundle);
      }
      Alert.alert(
        'Экспорт готов',
        `Собрано записей в ${tables.length} таблицах. В production-версии экспорт сохраняется в файл через expo-file-system.`,
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          gap: spacing.lg,
          paddingBottom: 100,
        }}
      >
        <Text style={[typography.h1, { color: colors.textPrimary }]}>
          Профиль
        </Text>

        <Card
          padding="lg"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.lg,
          }}
        >
          <Avatar name={profile?.full_name} size={64} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
              {profile?.full_name ?? 'Без имени'}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {session?.user.email}
            </Text>
          </View>
        </Card>

        <View style={{ gap: spacing.sm }}>
          <SectionTitle>Данные</SectionTitle>
          <MenuRow
            emoji="📥"
            label="Экспортировать все данные"
            onPress={handleExport}
            subtitle={exporting ? 'Готовим выгрузку…' : 'JSON-файл'}
          />
          <MenuRow
            emoji="🗑️"
            label="Удалить все мои данные"
            tone="coral"
            onPress={handleDeleteAll}
            subtitle="GDPR: безвозвратное удаление"
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <SectionTitle>Приложение</SectionTitle>
          <MenuRow emoji="🔔" label="Уведомления" onPress={() => {}} />
          <MenuRow emoji="🔗" label="Интеграции (Apple Health / Google Fit)" onPress={() => {}} />
          <MenuRow emoji="📅" label="Календарь" onPress={() => {}} />
          <MenuRow emoji="🔒" label="Конфиденциальность" onPress={() => {}} />
        </View>

        <Button
          title="Выйти"
          variant="secondary"
          fullWidth
          onPress={signOut}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionTitle({ children }: { children: string }) {
  const colors = useThemeColors();
  return (
    <Text
      style={[
        typography.caption,
        {
          color: colors.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 1,
          marginBottom: spacing.xs,
          marginLeft: spacing.sm,
        },
      ]}
    >
      {children}
    </Text>
  );
}

function MenuRow({
  emoji,
  label,
  subtitle,
  onPress,
  tone,
}: {
  emoji: string;
  label: string;
  subtitle?: string;
  onPress: () => void;
  tone?: 'coral';
}) {
  const colors = useThemeColors();
  const color = tone === 'coral' ? colors.coral : colors.textPrimary;

  return (
    <Pressable onPress={onPress}>
      <Card
        padding="md"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <Text style={{ fontSize: 22 }}>{emoji}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[typography.body, { color }]}>{label}</Text>
          {subtitle && (
            <Text style={[typography.tiny, { color: colors.textMuted }]}>
              {subtitle}
            </Text>
          )}
        </View>
        <Text style={{ color: colors.textMuted }}>›</Text>
      </Card>
    </Pressable>
  );
}
