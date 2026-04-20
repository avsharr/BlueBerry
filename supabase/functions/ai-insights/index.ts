// Edge Function: ai-insights
//
// Генерирует 1-2 персонализированных инсайта на основе снимка данных
// с помощью Claude. Вызывать реже, чем detect-patterns (например, раз в день) —
// тратит токены.

import { corsHeaders, handleCors } from '../_shared/cors.ts';
import { authedClient, getUserId } from '../_shared/supabase.ts';
import { claudeComplete } from '../_shared/anthropic.ts';
import {
  buildHealthContext,
  buildSystemPrompt,
} from '../_shared/context.ts';

const PROMPT = `
Based on the health data above, generate 1-2 actionable insights.
Each insight should be personal, specific, and evidence-based.
Respond ONLY with valid JSON (no markdown fences):
{
  "insights": [
    {
      "insight_type": "recommendation|pattern|milestone",
      "title": "Short title (max 50 chars)",
      "body": "2-3 sentences explaining the insight and what to do",
      "severity": "info|warning",
      "related_metrics": ["metric_type_1"]
    }
  ]
}
`.trim();

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const userId = await getUserId(req);
    const supa = authedClient(req);
    const ctx = await buildHealthContext(supa, userId);
    const system = buildSystemPrompt(ctx);

    const text = await claudeComplete({
      system,
      maxTokens: 800,
      temperature: 0.5,
      messages: [{ role: 'user', content: PROMPT }],
    });

    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed = JSON.parse(cleaned) as {
      insights: Array<{
        insight_type: string;
        title: string;
        body: string;
        severity: string;
        related_metrics?: string[];
      }>;
    };

    const rows = parsed.insights.map((i) => ({
      user_id: userId,
      insight_type: i.insight_type,
      title: i.title,
      body: i.body,
      severity: i.severity,
      related_metrics: i.related_metrics ?? [],
      expires_at: new Date(Date.now() + 3 * 24 * 3600_000).toISOString(),
    }));

    if (rows.length > 0) {
      await supa.from('ai_insights').insert(rows);
    }

    return new Response(JSON.stringify({ inserted: rows.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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
