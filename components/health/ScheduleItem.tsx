import { View, Text } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import {
  useThemeColors,
  spacing,
  typography,
} from '@/constants/theme';
import { formatTime } from '@/lib/date';
import type { CalendarEvent } from '@/types';

export interface ScheduleItemProps {
  event: CalendarEvent;
  // Если по историческим данным подобные события вызывают стресс —
  // передаём метку "стресс", иначе "норма".
  stressPrediction?: 'stress' | 'calm' | 'medication';
}

export function ScheduleItem({ event, stressPrediction }: ScheduleItemProps) {
  const colors = useThemeColors();

  const tagMap: Record<string, { label: string; tone: BadgeTone }> = {
    stress: { label: 'Вероятен стресс', tone: 'coral' },
    calm: { label: 'Норма', tone: 'teal' },
    medication: { label: 'Приём', tone: 'primary' },
  };
  const tag = stressPrediction ? tagMap[stressPrediction] : null;

  return (
    <Card padding="md" style={{ gap: spacing.xs }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {formatTime(event.start_time)} — {formatTime(event.end_time)}
        </Text>
        {tag && <Badge label={tag.label} tone={tag.tone} />}
      </View>
      <Text style={[typography.bodyBold, { color: colors.textPrimary }]}>
        {event.title}
      </Text>
    </Card>
  );
}
