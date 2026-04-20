// Подписка на изменение сессии Supabase и синхронизация с userStore.

import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useUserStore } from '@/stores/userStore';

export function useAuthSync(): void {
  const setSession = useUserStore((s) => s.setSession);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [setSession]);
}
