// Общий утилитарный модуль для Edge Functions.
// Deno runtime — используем fetch напрямую вместо Anthropic SDK, чтобы не тянуть npm.

const API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
const MODEL = 'claude-sonnet-4-5';
const API_URL = 'https://api.anthropic.com/v1/messages';

export interface ClaudeMessage {
  role: 'user' | 'assistant';
  content:
    | string
    | Array<
        | { type: 'text'; text: string }
        | {
            type: 'image';
            source: { type: 'base64'; media_type: string; data: string };
          }
        | {
            type: 'document';
            source: { type: 'base64'; media_type: string; data: string };
          }
      >;
}

export interface ClaudeOptions {
  system: string;
  messages: ClaudeMessage[];
  maxTokens?: number;
  temperature?: number;
}

function ensureKey(): string {
  if (!API_KEY) throw new Error('ANTHROPIC_API_KEY не установлен');
  return API_KEY;
}

/** Обычный запрос — возвращает полный ответ. */
export async function claudeComplete(opts: ClaudeOptions): Promise<string> {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ensureKey(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 2048,
      temperature: opts.temperature ?? 0.7,
      system: opts.system,
      messages: opts.messages,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Claude API ${res.status}: ${text}`);
  }
  const data = await res.json();
  const content = data.content?.[0];
  if (content?.type === 'text') return content.text as string;
  return '';
}

/**
 * Стриминговый запрос. Возвращает Response с SSE, чтобы Edge Function
 * мог отдать его клиенту прокси-стримом.
 */
export async function claudeStream(opts: ClaudeOptions): Promise<Response> {
  return fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ensureKey(),
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 2048,
      temperature: opts.temperature ?? 0.7,
      system: opts.system,
      messages: opts.messages,
      stream: true,
    }),
  });
}
