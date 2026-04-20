// Глобальное состояние пользователя — сессия + профиль.
// Используем Zustand, потому что это проще React Context + useReducer
// и даёт селекторную подписку.

import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { Profile } from '@/types';
import { supabase } from '@/lib/supabase';

interface UserState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  initialized: boolean;
  setSession: (session: Session | null) => void;
  loadProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  session: null,
  profile: null,
  loading: false,
  initialized: false,

  setSession: (session) => {
    set({ session, initialized: true });
    if (session) {
      void get().loadProfile();
    } else {
      set({ profile: null });
    }
  },

  loadProfile: async () => {
    const { session } = get();
    if (!session) return;
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();
      if (error) throw error;
      set({ profile: data as Profile });
    } finally {
      set({ loading: false });
    }
  },

  updateProfile: async (patch) => {
    const { session, profile } = get();
    if (!session || !profile) return;
    const { data, error } = await supabase
      .from('profiles')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', session.user.id)
      .select()
      .single();
    if (error) throw error;
    set({ profile: data as Profile });
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },
}));
