// ИИ-чат с контекстом здоровья пользователя.
// Стриминг через Supabase Edge Function, см. supabase/functions/ai-chat.

import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChatBubble } from '@/components/ai/ChatBubble';
import { TypingIndicator } from '@/components/ai/TypingIndicator';
import {
  useThemeColors,
  radius,
  spacing,
  typography,
} from '@/constants/theme';
import { useChatStore } from '@/stores/chatStore';
import { streamChat } from '@/lib/anthropic';
import type { ChatMessage } from '@/types';

const QUICK_PROMPTS = [
  'Почему я плохо сплю?',
  'Что со стрессом на этой неделе?',
  'Составь план дня',
  'К какому врачу обратиться?',
];

export default function AIChatScreen() {
  const colors = useThemeColors();
  const [input, setInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messages = useChatStore((s) => s.messages);
  const streaming = useChatStore((s) => s.streaming);
  const streamingBuffer = useChatStore((s) => s.streamingBuffer);
  const conversationId = useChatStore((s) => s.conversationId);
  const appendMessage = useChatStore((s) => s.appendMessage);
  const startStream = useChatStore((s) => s.startStream);
  const appendDelta = useChatStore((s) => s.appendStreamDelta);
  const finishStream = useChatStore((s) => s.finishStream);

  useEffect(() => {
    const t = setTimeout(
      () => scrollRef.current?.scrollToEnd({ animated: true }),
      80,
    );
    return () => clearTimeout(t);
  }, [messages.length, streamingBuffer]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const userMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    appendMessage(userMsg);
    setInput('');
    startStream();

    const nextMessages = [...messages, userMsg];
    const controller = new AbortController();
    abortRef.current = controller;

    await streamChat({
      messages: nextMessages.slice(-10),
      conversationId: conversationId ?? undefined,
      signal: controller.signal,
      onToken: (delta) => appendDelta(delta),
      onDone: (fullText) => finishStream(fullText),
      onError: (err) => {
        // eslint-disable-next-line no-console
        console.warn('[ai-chat]', err.message);
        finishStream(
          'Не удалось получить ответ. Проверьте соединение и попробуйте ещё раз.',
        );
      },
    });
  }

  const empty = messages.length === 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <View
          style={{
            padding: spacing.xl,
            paddingBottom: spacing.md,
          }}
        >
          <Text style={[typography.h2, { color: colors.textPrimary }]}>
            ✨ Ассистент
          </Text>
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Видит ваши данные. Не ставит диагнозов.
          </Text>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.xl,
            paddingBottom: spacing.lg,
            gap: spacing.xs,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {empty && (
            <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
              <Text
                style={[
                  typography.body,
                  { color: colors.textSecondary, textAlign: 'center' },
                ]}
              >
                С чего начнём?
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: spacing.sm,
                  justifyContent: 'center',
                }}
              >
                {QUICK_PROMPTS.map((q) => (
                  <Pressable key={q} onPress={() => send(q)}>
                    <View
                      style={{
                        backgroundColor: colors.primaryLight,
                        paddingHorizontal: spacing.lg,
                        paddingVertical: spacing.sm,
                        borderRadius: radius.full,
                      }}
                    >
                      <Text
                        style={[typography.label, { color: colors.primary }]}
                      >
                        {q}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} />
          ))}

          {streaming && streamingBuffer.length > 0 && (
            <ChatBubble
              message={{
                id: 'streaming',
                role: 'assistant',
                content: streamingBuffer,
                created_at: new Date().toISOString(),
              }}
            />
          )}
          {streaming && streamingBuffer.length === 0 && <TypingIndicator />}
        </ScrollView>

        {/* Input */}
        <View
          style={{
            flexDirection: 'row',
            padding: spacing.md,
            paddingBottom: spacing.lg,
            gap: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.card,
          }}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Спросите что-нибудь…"
            placeholderTextColor={colors.textMuted}
            style={{
              flex: 1,
              backgroundColor: colors.bg,
              borderRadius: radius.full,
              paddingHorizontal: spacing.lg,
              color: colors.textPrimary,
              fontSize: typography.body.fontSize,
            }}
            editable={!streaming}
            onSubmitEditing={() => send(input)}
            returnKeyType="send"
          />
          <Pressable
            onPress={() => send(input)}
            disabled={streaming || !input.trim()}
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.full,
              backgroundColor:
                streaming || !input.trim() ? colors.border : colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 18 }}>↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
