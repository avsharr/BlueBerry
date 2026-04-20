// Модалка ручного ввода метрики.

import { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { Card } from '@/components/ui/Card';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';
import { METRICS } from '@/constants/metrics';
import { useMetricsStore } from '@/stores/metricsStore';
import { useUserStore } from '@/stores/userStore';
import type { MetricType } from '@/types';

const QUICK_TYPES: MetricType[] = [
  'blood_pressure_systolic',
  'blood_pressure_diastolic',
  'heart_rate',
  'hrv',
  'cortisol',
  'glucose',
  'weight',
  'spo2',
];

export default function LogMetricsScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const [type, setType] = useState<MetricType>('blood_pressure_systolic');
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const logMetric = useMetricsStore((s) => s.logMetric);
  const session = useUserStore((s) => s.session);
  const qc = useQueryClient();

  async function save() {
    if (!session) return;
    const n = parseFloat(value.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) {
      Alert.alert('Неверное значение', 'Введите корректное число');
      return;
    }
    setSaving(true);
    try {
      await logMetric({
        userId: session.user.id,
        metricType: type,
        value: n,
        unit: METRICS[type].unit,
        notes: notes || undefined,
      });
      await qc.invalidateQueries({ queryKey: ['metrics'] });
      router.back();
    } catch (err) {
      Alert.alert('Не удалось сохранить', err instanceof Error ? err.message : '');
    } finally {
      setSaving(false);
    }
  }

  const meta = METRICS[type];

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
            Новый показатель
          </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={[typography.body, { color: colors.primary }]}>
              Отмена
            </Text>
          </Pressable>
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[typography.label, { color: colors.textSecondary }]}>
            Тип показателя
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {QUICK_TYPES.map((k) => {
              const active = k === type;
              const m = METRICS[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => setType(k)}
                  style={{
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    backgroundColor: active ? colors.primary : colors.card,
                    borderRadius: radius.full,
                    borderWidth: 1,
                    borderColor: active ? colors.primary : colors.border,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Text>{m.icon}</Text>
                  <Text
                    style={[
                      typography.label,
                      {
                        color: active ? '#FFFFFF' : colors.textPrimary,
                      },
                    ]}
                  >
                    {m.shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Card variant="tinted">
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {meta.description}
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Норма: {meta.normalMin}–{meta.normalMax} {meta.unit}
          </Text>
        </Card>

        <TextField
          label={`Значение (${meta.unit})`}
          value={value}
          onChangeText={setValue}
          keyboardType="decimal-pad"
          placeholder="0"
        />

        <TextField
          label="Заметка (необязательно)"
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Button
          title="Сохранить"
          size="lg"
          fullWidth
          loading={saving}
          onPress={save}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
