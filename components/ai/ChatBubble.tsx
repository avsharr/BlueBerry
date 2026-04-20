import { View, Text } from 'react-native';
import { useThemeColors, radius, spacing, typography } from '@/constants/theme';
import type { ChatMessage } from '@/types';

export interface ChatBubbleProps {
  message: ChatMessage;
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const colors = useThemeColors();
  const isUser = message.role === 'user';

  return (
    <View
      style={{
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '84%',
        marginVertical: spacing.xs,
      }}
    >
      <View
        style={{
          backgroundColor: isUser ? colors.primary : colors.card,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderRadius: radius.lg,
          borderBottomRightRadius: isUser ? 4 : radius.lg,
          borderBottomLeftRadius: isUser ? radius.lg : 4,
          borderWidth: isUser ? 0 : 1,
          borderColor: colors.border,
        }}
      >
        <Text
          style={[
            typography.body,
            { color: isUser ? '#FFFFFF' : colors.textPrimary },
          ]}
        >
          {message.content}
        </Text>
      </View>
    </View>
  );
}
