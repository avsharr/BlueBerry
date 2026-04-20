import { Pressable, Text, View } from 'react-native';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';

export interface QuickActionProps {
  icon: string;
  label: string;
  onPress: () => void;
}

export function QuickAction({ icon, label, onPress }: QuickActionProps) {
  const colors = useThemeColors();

  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      {({ pressed }) => (
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: radius.lg,
            padding: spacing.md,
            alignItems: 'center',
            gap: spacing.xs,
            opacity: pressed ? 0.7 : 1,
            borderWidth: 1,
            borderColor: colors.border,
            minHeight: 88,
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 28 }}>{icon}</Text>
          <Text
            style={[typography.tiny, { color: colors.textSecondary, textAlign: 'center' }]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
