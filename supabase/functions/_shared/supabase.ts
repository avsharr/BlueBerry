// Создание клиентов Supabase из Edge Function.
//  - `authedClient(req)` — клиент с JWT пользователя, применяет RLS.
//  - `serviceClient()` — клиент с service_role, обходит RLS (использовать осторожно).

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  );
}

export function authedClient(req: Request): SupabaseClient {
  const authHeader = req.headers.get('Authorization') ?? '';
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } },
    },
  );
}

export async function getUserId(req: Request): Promise<string> {
  const supa = authedClient(req);
  const { data, error } = await supa.auth.getUser();
  if (error || !data.user) throw new Error('Не авторизован');
  return data.user.id;
}
