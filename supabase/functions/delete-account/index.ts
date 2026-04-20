// Edge Function: delete-account
//
// Удаляет аккаунт пользователя — CASCADE снесёт все связанные данные по FK.
// Требует service_role, т.к. только он может удалять из auth.users.

import { corsHeaders, handleCors } from '../_shared/cors.ts';
import { getUserId, serviceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const userId = await getUserId(req);
    const svc = serviceClient();
    const { error } = await svc.auth.admin.deleteUser(userId);
    if (error) throw error;
    return new Response(JSON.stringify({ ok: true }), {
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
