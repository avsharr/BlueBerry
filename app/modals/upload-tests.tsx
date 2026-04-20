// Загрузка медицинского документа и запуск анализа через Edge Function.

import { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { analyzeLabs } from '@/lib/anthropic';
import { useUserStore } from '@/stores/userStore';
import type { LabAnalysisResult, BiomarkerStatus } from '@/types';

type Step = 'pick' | 'uploading' | 'analyzing' | 'result' | 'error';

export default function UploadTestsScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const session = useUserStore((s) => s.session);
  const [step, setStep] = useState<Step>('pick');
  const [error, setError] = useState('');
  const [result, setResult] = useState<LabAnalysisResult | null>(null);

  async function uploadAndAnalyze(
    uri: string,
    filename: string,
    mimeType: string,
  ) {
    if (!session) return;
    try {
      setStep('uploading');
      const userId = session.user.id;
      const fileExt = filename.split('.').pop() ?? 'jpg';
      const path = `${userId}/${Date.now()}.${fileExt}`;

      // Читаем файл как base64 и загружаем в Supabase Storage.
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const bytes = decodeBase64(base64);

      const { error: upErr } = await supabase.storage
        .from('lab-documents')
        .upload(path, bytes, {
          contentType: mimeType,
          upsert: false,
        });
      if (upErr) throw upErr;

      // Создаём запись.
      const { data: docRow, error: insErr } = await supabase
        .from('lab_documents')
        .insert({
          user_id: userId,
          filename,
          storage_path: path,
        })
        .select()
        .single();
      if (insErr) throw insErr;

      setStep('analyzing');
      const { analysis } = await analyzeLabs(docRow.id);
      setResult(analysis);
      setStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      setStep('error');
    }
  }

  async function pickImage(from: 'camera' | 'library') {
    const perm =
      from === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Нужен доступ', 'Разрешите доступ в настройках');
      return;
    }
    const result =
      from === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.85 });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    await uploadAndAnalyze(
      asset.uri,
      asset.fileName ?? `scan_${Date.now()}.jpg`,
      asset.mimeType ?? 'image/jpeg',
    );
  }

  async function pickDocument() {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets[0]) return;
    const a = res.assets[0];
    await uploadAndAnalyze(
      a.uri,
      a.name,
      a.mimeType ?? 'application/pdf',
    );
  }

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
            Анализ документа
          </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={[typography.body, { color: colors.primary }]}>
              Закрыть
            </Text>
          </Pressable>
        </View>

        {step === 'pick' && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              Загрузите фото или PDF с результатами анализов. Claude извлечёт
              все показатели и объяснит их.
            </Text>
            <Button
              title="📷  Сфотографировать"
              size="lg"
              fullWidth
              onPress={() => pickImage('camera')}
            />
            <Button
              title="🖼️  Выбрать из галереи"
              size="lg"
              variant="secondary"
              fullWidth
              onPress={() => pickImage('library')}
            />
            <Button
              title="📄  Выбрать PDF"
              size="lg"
              variant="secondary"
              fullWidth
              onPress={pickDocument}
            />
          </View>
        )}

        {(step === 'uploading' || step === 'analyzing') && (
          <Card padding="xl" style={{ alignItems: 'center', gap: spacing.lg }}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
              {step === 'uploading' ? 'Загружаем документ…' : 'ИИ анализирует результаты…'}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              Обычно занимает 10–30 секунд
            </Text>
          </Card>
        )}

        {step === 'error' && (
          <Card variant="tinted" tint={colors.coralLight} style={{ gap: spacing.md }}>
            <Text style={[typography.bodyBold, { color: colors.coral }]}>
              Что-то пошло не так
            </Text>
            <Text style={[typography.body, { color: colors.textPrimary }]}>
              {error}
            </Text>
            <Button
              title="Попробовать снова"
              onPress={() => {
                setStep('pick');
                setError('');
              }}
            />
          </Card>
        )}

        {step === 'result' && result && <ResultView result={result} />}
      </ScrollView>
    </SafeAreaView>
  );
}

function ResultView({ result }: { result: LabAnalysisResult }) {
  const colors = useThemeColors();

  const statusTone: Record<BiomarkerStatus, BadgeTone> = {
    normal: 'teal',
    low: 'amber',
    high: 'amber',
    critical: 'coral',
  };
  const statusLabel: Record<BiomarkerStatus, string> = {
    normal: 'Норма',
    low: 'Ниже нормы',
    high: 'Выше нормы',
    critical: 'Критично',
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Card variant="tinted">
        <Text style={[typography.bodyBold, { color: colors.primary }]}>
          Итог
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textPrimary, marginTop: spacing.xs },
          ]}
        >
          {result.summary}
        </Text>
      </Card>

      {result.flags.length > 0 && (
        <Card variant="tinted" tint={colors.coralLight}>
          <Text style={[typography.bodyBold, { color: colors.coral }]}>
            На что обратить внимание
          </Text>
          {result.flags.map((f, i) => (
            <Text
              key={i}
              style={[
                typography.body,
                { color: colors.textPrimary, marginTop: 4 },
              ]}
            >
              • {f}
            </Text>
          ))}
        </Card>
      )}

      <Text style={[typography.h3, { color: colors.textPrimary }]}>
        Показатели
      </Text>
      {result.biomarkers.map((b, i) => (
        <Card key={i} padding="md" style={{ gap: spacing.xs }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
              {b.name}
            </Text>
            <Badge label={statusLabel[b.status]} tone={statusTone[b.status]} />
          </View>
          <Text style={[typography.body, { color: colors.textPrimary }]}>
            {b.value} {b.unit}
            {b.reference_min !== null && b.reference_max !== null && (
              <Text style={{ color: colors.textMuted }}>
                {'  '}
                (норма {b.reference_min}–{b.reference_max})
              </Text>
            )}
          </Text>
        </Card>
      ))}

      {result.recommendations.length > 0 && (
        <Card variant="tinted">
          <Text style={[typography.bodyBold, { color: colors.primary }]}>
            Рекомендации
          </Text>
          {result.recommendations.map((r, i) => (
            <Text
              key={i}
              style={[
                typography.body,
                { color: colors.textPrimary, marginTop: 4 },
              ]}
            >
              • {r}
            </Text>
          ))}
        </Card>
      )}
    </View>
  );
}

// Минимальный base64 → Uint8Array без зависимостей.
function decodeBase64(b64: string): Uint8Array {
  const binary =
    typeof atob === 'function'
      ? atob(b64)
      : // eslint-disable-next-line @typescript-eslint/no-require-imports
        Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
