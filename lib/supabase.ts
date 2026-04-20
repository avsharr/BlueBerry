// Supabase клиент — один экземпляр на приложение.
// Токены живут в Expo SecureStore (не AsyncStorage) для безопасности.

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // eslint-disable-next-line no-console
  console.warn(
    '[VitalMind] Supabase env vars отсутствуют. Установи EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY.',
  );
}

// Chunked storage для SecureStore — у него лимит ~2048 байт на запись.
// JWT обычно помещается, но рефреш-токены сессии могут превышать.
const SECURE_CHUNK_LIMIT = 1800;

const secureChunkedStorage: SupportedStorage = {
  async getItem(key) {
    const count = await SecureStore.getItemAsync(`${key}::count`);
    if (!count) {
      return SecureStore.getItemAsync(key);
    }
    const parts: string[] = [];
    const n = parseInt(count, 10);
    for (let i = 0; i < n; i++) {
      const chunk = await SecureStore.getItemAsync(`${key}::${i}`);
      if (chunk === null) return null;
      parts.push(chunk);
    }
    return parts.join('');
  },
  async setItem(key, value) {
    if (value.length <= SECURE_CHUNK_LIMIT) {
      await SecureStore.setItemAsync(key, value);
      await SecureStore.deleteItemAsync(`${key}::count`);
      return;
    }
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += SECURE_CHUNK_LIMIT) {
      chunks.push(value.slice(i, i + SECURE_CHUNK_LIMIT));
    }
    await SecureStore.setItemAsync(`${key}::count`, String(chunks.length));
    await Promise.all(
      chunks.map((c, i) => SecureStore.setItemAsync(`${key}::${i}`, c)),
    );
  },
  async removeItem(key) {
    const count = await SecureStore.getItemAsync(`${key}::count`);
    if (count) {
      const n = parseInt(count, 10);
      await Promise.all(
        Array.from({ length: n }, (_, i) =>
          SecureStore.deleteItemAsync(`${key}::${i}`),
        ),
      );
      await SecureStore.deleteItemAsync(`${key}::count`);
    }
    await SecureStore.deleteItemAsync(key);
  },
};

// Web fallback — в браузере SecureStore недоступен
const storage: SupportedStorage =
  Platform.OS === 'web' ? AsyncStorage : secureChunkedStorage;

export const supabase = createClient(
  SUPABASE_URL ?? 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY ?? 'placeholder',
  {
    auth: {
      storage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
