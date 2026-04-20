// Edge Function: ai-chat
//
// Принимает массив сообщений пользователя + assistant, добавляет системный
// промпт со снимком данных здоровья, проксирует стрим от Claude клиенту.

import { corsHeaders, handleCors } from '../_shared/cors.ts';
import { authedClient, getUserId } from '../_shared/supabase.ts';
import { claudeStream } from '../_shared/anthropic.ts';
import {
  buildHealthContext,
  buildSystemPrompt,
} from '../_shared/context.ts';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const userId = await getUserId(req);
    const supabase = authedClient(req);

    const body = (await req.json()) as {
      messages: IncomingMessage[];
      conversationId?: string;
    };

    const context = await buildHealthContext(supabase, userId);
    const system = buildSystemPrompt(context);

    const upstream = await claudeStream({
      system,
      messages: body.messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      maxTokens: 1500,
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text();
      return new Response(text, {
        status: upstream.status,
        headers: corsHeaders,
      });
    }

    // Преобразуем Anthropic SSE в наш формат { delta: string }
    const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        const text = new TextDecoder().decode(chunk);
        for (const line of text.split('\n')) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const evt = JSON.parse(payload);
            if (
              evt.type === 'content_block_delta' &&
              evt.delta?.type === 'text_delta'
            ) {
              const out = `data: ${JSON.stringify({ delta: evt.delta.text })}\n\n`;
              controller.enqueue(new TextEncoder().encode(out));
            }
          } catch {
            // игнорируем некорректные строки
          }
        }
      },
      flush(controller) {
        controller.enqueue(
          new TextEncoder().encode('data: [DONE]\n\n'),
        );
      },
    });

    upstream.body.pipeTo(writable).catch(() => {
      // соединение разорвано — нормальная ситуация
    });

    return new Response(readable, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }
});
