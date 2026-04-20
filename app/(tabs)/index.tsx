// Home Dashboard — главный экран приложения.

import { ScrollView, View, Text, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { MetricCard } from '@/components/ui/MetricCard';
import { QuickAction } from '@/components/ui/QuickAction';
import { HealthScoreRing } from '@/components/health/HealthScoreRing';
import { ScheduleItem } from '@/components/health/ScheduleItem';
import { InsightBanner } from '@/components/ai/InsightBanner';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';
import { useUserStore } from '@/stores/userStore';
import { useHealthScore } from '@/hooks/useHealthScore';
import {
  useRecentMetrics,
  useUpcomingEvents,
  useActiveInsights,
} from '@/hooks/useHealthData';
import {
  latestValue,
  weeklyTrendPct,
} from '@/lib/metric-aggregation';
import { greetingByHour } from '@/lib/date';
import { useState, useCallback } from 'react';

export default function HomeScreen() {
  const colors = useThemeColors();
  const router = useRouter();
  const profile = useUserStore((s) => s.profile);
  const { data: score } = useHealthScore();
  const metrics = useRecentMetrics(30);
  const events = useUpcomingEvents(3);
  const insights = useActiveInsights();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await qc.invalidateQueries();
    setRefreshing(false);
  }, [qc]);

  const firstName = profile?.full_name?.split(' ')[0] ?? '';
  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const topInsight = insights.data?.[0] ?? null;
  const metricsData = metrics.data ?? [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          padding: spacing.xl,
          gap: spacing.lg,
          paddingBottom: 100,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: spacing.xs }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>
              {todayLabel}
            </Text>
            <Text style={[typography.h2, { color: colors.textPrimary }]}>
              {greetingByHour()}
              {firstName ? `, ${firstName}` : ''}
            </Text>
          </View>
          <Avatar name={profile?.full_name} />
        </View>

        {/* Health Score */}
        <Card padding="xl" style={{ alignItems: 'center', gap: spacing.md }}>
          <Text style={[typography.label, { color: colors.textSecondary }]}>
            Индекс здоровья
          </Text>
          <HealthScoreRing score={score?.total ?? 0} size={160} />
          {score && (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.lg,
                marginTop: spacing.sm,
              }}
            >
              <Breakdown label="Сон" value={score.sleep} />
              <Breakdown label="ВСР" value={score.hrv} />
              <Breakdown label="Давл." value={score.bloodPressure} />
              <Breakdown label="Стресс" value={score.stress} />
            </View>
          )}
        </Card>

        {/* Insight banner */}
        {topInsight && (
          <InsightBanner
            insight={topInsight}
            onPress={() => router.push('/(tabs)/ai')}
          />
        )}

        {/* Metrics grid 2x2 */}
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            Ваши показатели
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <MetricCard
              type="blood_pressure_systolic"
              value={latestValue(metricsData, 'blood_pressure_systolic')}
              trendPct={weeklyTrendPct(metricsData, 'blood_pressure_systolic')}
              onPress={() => router.push('/(tabs)/data')}
            />
            <MetricCard
              type="cortisol"
              value={latestValue(metricsData, 'cortisol')}
              trendPct={weeklyTrendPct(metricsData, 'cortisol')}
              onPress={() => router.push('/(tabs)/data')}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <MetricCard
              type="hrv"
              value={latestValue(metricsData, 'hrv')}
              trendPct={weeklyTrendPct(metricsData, 'hrv')}
              onPress={() => router.push('/(tabs)/data')}
            />
            <MetricCard
              type="heart_rate"
              value={latestValue(metricsData, 'heart_rate')}
              trendPct={weeklyTrendPct(metricsData, 'heart_rate')}
              onPress={() => router.push('/(tabs)/data')}
            />
          </View>
        </View>

        {/* Today schedule */}
        {(events.data?.length ?? 0) > 0 && (
          <View style={{ gap: spacing.md }}>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>
              Сегодня
            </Text>
            {(events.data ?? []).map((e) => (
              <ScheduleItem key={e.id} event={e} />
            ))}
          </View>
        )}

        {/* Quick actions */}
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.h3, { color: colors.textPrimary }]}>
            Быстрые действия
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <QuickAction
              icon="📋"
              label="Загрузить анализы"
              onPress={() => router.push('/modals/upload-tests')}
            />
            <QuickAction
              icon="📝"
              label="Пройти тест"
              onPress={() => router.push('/modals/take-test')}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <QuickAction
              icon="➕"
              label="Внести показатель"
              onPress={() => router.push('/modals/log-metrics')}
            />
            <QuickAction
              icon="💬"
              label="Спросить ИИ"
              onPress={() => router.push('/(tabs)/ai')}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Breakdown({ label, value }: { label: string; value: number }) {
  const colors = useThemeColors();
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
        {value}
      </Text>
      <Text style={[typography.tiny, { color: colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
}
