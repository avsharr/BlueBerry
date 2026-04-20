import { useState } from 'react';
import { View, Text, ScrollView, Alert } from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { useThemeColors, spacing, typography } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

const schema = z.object({
  fullName: z.string().min(2, 'Введите имя'),
  email: z.string().email('Неверный email'),
  password: z
    .string()
    .min(8, 'Минимум 8 символов')
    .regex(/[A-Z]/, 'Нужна хотя бы одна заглавная буква')
    .regex(/[0-9]/, 'Нужна хотя бы одна цифра'),
});

type Form = z.infer<typeof schema>;

export default function RegisterScreen() {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  const onSubmit = async ({ email, password, fullName }: Form) => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (error) throw error;

      // Создаём профиль. Edge-триггер на БД мог бы сделать это автоматически —
      // см. миграцию для соответствующего handle_new_user trigger.
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
        });
      }

      if (!data.session) {
        Alert.alert(
          'Проверьте почту',
          'Мы отправили ссылку подтверждения. После подтверждения вы сможете войти.',
        );
      }
    } catch (err) {
      Alert.alert(
        'Не удалось создать аккаунт',
        err instanceof Error ? err.message : 'Попробуйте ещё раз',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          padding: spacing.xl,
          gap: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.sm, marginTop: spacing.xl }}>
          <Text style={[typography.h1, { color: colors.textPrimary }]}>
            Создать аккаунт
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Пара шагов — и начнём следить за вашим здоровьем
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
          <Controller
            control={control}
            name="fullName"
            render={({ field, fieldState }) => (
              <TextField
                label="Имя"
                value={field.value}
                onChangeText={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field, fieldState }) => (
              <TextField
                label="Email"
                value={field.value}
                onChangeText={field.onChange}
                autoCapitalize="none"
                keyboardType="email-address"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <TextField
                label="Пароль"
                value={field.value}
                onChangeText={field.onChange}
                secureTextEntry
                error={fieldState.error?.message}
              />
            )}
          />
        </View>

        <Button
          title="Создать аккаунт"
          size="lg"
          fullWidth
          loading={loading}
          onPress={handleSubmit(onSubmit)}
        />

        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Уже есть аккаунт?
          </Text>
          <Link href="/(auth)/login">
            <Text style={[typography.bodyBold, { color: colors.primary }]}>
              Войти
            </Text>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
