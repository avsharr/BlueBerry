// Состояние чата с ИИ: активная беседа, входящие дельты стрима.

import { create } from 'zustand';
import type { ChatMessage } from '@/types';

interface ChatState {
  messages: ChatMessage[];
  streaming: boolean;
  streamingBuffer: string;
  conversationId: string | null;
  setConversationId: (id: string | null) => void;
  setMessages: (messages: ChatMessage[]) => void;
  appendMessage: (msg: ChatMessage) => void;
  startStream: () => void;
  appendStreamDelta: (delta: string) => void;
  finishStream: (finalText: string) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  streaming: false,
  streamingBuffer: '',
  conversationId: null,

  setConversationId: (id) => set({ conversationId: id }),
  setMessages: (messages) => set({ messages }),
  appendMessage: (msg) =>
    set((s) => ({ messages: [...s.messages, msg] })),

  startStream: () => set({ streaming: true, streamingBuffer: '' }),
  appendStreamDelta: (delta) =>
    set((s) => ({ streamingBuffer: s.streamingBuffer + delta })),
  finishStream: (finalText) =>
    set((s) => ({
      streaming: false,
      streamingBuffer: '',
      messages: [
        ...s.messages,
        {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: finalText,
          created_at: new Date().toISOString(),
        },
      ],
    })),

  reset: () =>
    set({
      messages: [],
      streaming: false,
      streamingBuffer: '',
      conversationId: null,
    }),
}));
