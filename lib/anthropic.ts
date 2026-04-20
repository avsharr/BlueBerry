// Клиентский слой для работы с Claude через Supabase Edge Functions.
// ВАЖНО: Anthropic API key ТОЛЬКО на сервере. На клиенте — никогда.
//
// Все вызовы Claude идут через Edge Functions:
//   - ai-chat         — стриминговый чат с контекстом здоровья
//   - analyze-labs    — разбор медицинских документов
//   - detect-patterns — поиск паттернов в данных
//   - ai-insights     — генерация инсайтов

import { supabase } from './supabase';
import type { ChatMessage, LabAnalysisResult } from '@/types';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';

async function authHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Не авторизован');
  return { Authorization: `Bearer ${token}` };
}

export interface StreamChatOptions {
  messages: ChatMessage[];
  conversationId?: string;
  signal?: AbortSignal;
  onToken: (delta: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: Error) => void;
}

/**
 * Запускает стриминговый чат. Edge Function возвращает text/event-stream
 * с дельтами. Парсим построчно и вызываем onToken на каждую дельту.
 */
export async function streamChat(opts: StreamChatOptions): Promise<void> {
  const { messages, conversationId, signal, onToken, onDone, onError } = opts;
  try {
    const headers = await authHeader();
    const response = await fetch(`${SUPABASE_URL}/functions/v1/ai-chat`, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages, conversationId }),
      signal,
    });

    if (!response.ok || !response.body) {
      throw new Error(`Edge Function error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    // eslint-disable-next-line no-constant-condition
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Разбиваем по SSE-разделителю (двойной перевод строки)
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const event of events) {
        const line = event.split('\n').find((l) => l.startsWith('data: '));
        if (!line) continue;
        const payload = line.slice(6).trim();
        if (payload === '[DONE]') continue;
        try {
          const parsed = JSON.parse(payload) as { delta?: string };
          if (parsed.delta) {
            fullText += parsed.delta;
            onToken(parsed.delta);
          }
        } catch {
          // игнорируем некорректные строки — могут быть служебные
        }
      }
    }
    onDone(fullText);
  } catch (err) {
    onError(err instanceof Error ? err : new Error(String(err)));
  }
}

export interface AnalyzeLabsResponse {
  analysis: LabAnalysisResult;
  metricsSaved: number;
}

/**
 * Запускает анализ документа. Файл уже должен быть загружен в Supabase Storage,
 * передаём storage_path и id записи в lab_documents.
 */
export async function analyzeLabs(
  documentId: string,
): Promise<AnalyzeLabsResponse> {
  const headers = await authHeader();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/analyze-labs`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentId }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`analyze-labs failed: ${response.status} — ${text}`);
  }
  return response.json();
}
