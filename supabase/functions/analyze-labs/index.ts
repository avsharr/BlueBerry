// Edge Function: analyze-labs
//
// Вход: { documentId }. Читаем документ из Storage, отправляем в Claude
// с vision, получаем структурированный JSON, сохраняем в lab_documents и
// создаём соответствующие health_metrics.

import { corsHeaders, handleCors } from '../_shared/cors.ts';
import { authedClient, getUserId, serviceClient } from '../_shared/supabase.ts';
import { claudeComplete } from '../_shared/anthropic.ts';

const ANALYSIS_PROMPT = `
Analyze this medical lab document. Extract ALL biomarkers and test results.
Return ONLY valid JSON (no markdown fences, no prose) in this exact format:
{
  "document_type": "blood_test|hormone_panel|urine|other",
  "test_date": "YYYY-MM-DD or null",
  "lab_name": "string or null",
  "biomarkers": [
    {
      "name": "Cortisol",
      "value": 18.2,
      "unit": "nmol/L",
      "reference_min": 6.2,
      "reference_max": 19.4,
      "status": "normal|low|high|critical",
      "metric_type": "cortisol|hrv|heart_rate|glucose|blood_pressure_systolic|blood_pressure_diastolic|weight|temperature|spo2|null"
    }
  ],
  "summary": "Brief plain-language summary in the user's language",
  "flags": ["List of concerning findings if any"],
  "recommendations": ["Consult with which specialist if needed"]
}
`.trim();

function mimeFromFilename(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic') return 'image/heic';
  return 'image/jpeg';
}

async function toBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < buf.byteLength; i++) {
    binary += String.fromCharCode(buf[i]);
  }
  return btoa(binary);
}

function extractJson(text: string): unknown {
  // Claude иногда оборачивает JSON в ```json ... ```
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  return JSON.parse(cleaned);
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const userId = await getUserId(req);
    const service = serviceClient();
    const user = authedClient(req);

    const { documentId } = (await req.json()) as { documentId: string };
    if (!documentId) throw new Error('documentId обязателен');

    // Получаем запись
    const { data: doc, error: docErr } = await user
      .from('lab_documents')
      .select('*')
      .eq('id', documentId)
      .single();
    if (docErr || !doc) throw new Error('Документ не найден');

    // Скачиваем файл (service — bypass RLS)
    const { data: fileBlob, error: dlErr } = await service.storage
      .from('lab-documents')
      .download(doc.storage_path);
    if (dlErr || !fileBlob) throw dlErr ?? new Error('Не удалось скачать файл');

    const base64 = await toBase64(fileBlob);
    const mimeType = mimeFromFilename(doc.filename);
    const isPdf = mimeType === 'application/pdf';

    const contentPart = isPdf
      ? {
          type: 'document' as const,
          source: { type: 'base64' as const, media_type: mimeType, data: base64 },
        }
      : {
          type: 'image' as const,
          source: { type: 'base64' as const, media_type: mimeType, data: base64 },
        };

    const responseText = await claudeComplete({
      system:
        'You are a meticulous medical lab-report analyzer. Extract structured biomarker data.',
      maxTokens: 3000,
      temperature: 0.2,
      messages: [
        {
          role: 'user',
          content: [contentPart, { type: 'text', text: ANALYSIS_PROMPT }],
        },
      ],
    });

    const analysis = extractJson(responseText) as {
      document_type?: string;
      test_date?: string | null;
      lab_name?: string | null;
      biomarkers: Array<{
        name: string;
        value: number;
        unit: string;
        metric_type?: string | null;
      }>;
      summary: string;
      flags?: string[];
      recommendations?: string[];
    };

    // Сохраняем результат
    await user
      .from('lab_documents')
      .update({
        analyzed: true,
        analysis_result: analysis,
        document_type: analysis.document_type ?? null,
        test_date: analysis.test_date ?? null,
      })
      .eq('id', documentId);

    // Создаём health_metrics для извлечённых биомаркеров
    const recordedAt = analysis.test_date
      ? new Date(analysis.test_date).toISOString()
      : new Date().toISOString();

    const rows = (analysis.biomarkers ?? [])
      .filter((b) => b.metric_type && Number.isFinite(b.value))
      .map((b) => ({
        user_id: userId,
        metric_type: b.metric_type!,
        value: b.value,
        unit: b.unit,
        recorded_at: recordedAt,
        source: 'lab_upload',
        notes: `Извлечено из: ${doc.filename}`,
      }));

    if (rows.length > 0) {
      await user.from('health_metrics').insert(rows);
    }

    return new Response(
      JSON.stringify({ analysis, metricsSaved: rows.length }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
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
