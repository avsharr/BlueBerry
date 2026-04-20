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
  email: z.string().email('Неверный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
});

type Form = z.infer<typeof schema>;

export default function LoginScreen() {
  const colors = useThemeColors();
  const [loading, setLoading] = useState(false);
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: Form) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword(values);
      if (error) throw error;
      // Навигация происходит автоматически через onAuthStateChange → RootNavGuard
    } catch (err) {
      Alert.alert(
        'Не удалось войти',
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
            С возвращением
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Войдите, чтобы продолжить следить за здоровьем
          </Text>
        </View>

        <View style={{ gap: spacing.md }}>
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
          title="Войти"
          size="lg"
          fullWidth
          loading={loading}
          onPress={handleSubmit(onSubmit)}
        />

        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Ещё нет аккаунта?
          </Text>
          <Link href="/(auth)/register">
            <Text style={[typography.bodyBold, { color: colors.primary }]}>
              Создать
            </Text>
          </Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
