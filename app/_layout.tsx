// Корневой layout Expo Router. Здесь поднимаем:
//  - SafeAreaProvider
//  - React Query client
//  - Подписка на auth-сессию
//  - Навигация между (auth) и (tabs) по состоянию сессии

import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { View, ActivityIndicator } from 'react-native';
import { useAuthSync } from '@/hooks/useAuth';
import { useUserStore } from '@/stores/userStore';
import { useThemeColors } from '@/constants/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
});

function RootNavGuard() {
  const router = useRouter();
  const segments = useSegments();
  const session = useUserStore((s) => s.session);
  const initialized = useUserStore((s) => s.initialized);

  useEffect(() => {
    if (!initialized) return;
    const first = segments[0];
    const inAuth = first === '(auth)';

    if (!session && !inAuth) {
      router.replace('/(auth)/welcome');
    } else if (session && inAuth) {
      router.replace('/(tabs)');
    }
  }, [session, initialized, segments, router]);

  return null;
}

function AppRoot() {
  useAuthSync();
  const colors = useThemeColors();
  const initialized = useUserStore((s) => s.initialized);

  if (!initialized) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <RootNavGuard />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="modals/upload-tests"
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen
          name="modals/log-metrics"
          options={{ presentation: 'modal' }}
        />
        <Stack.Screen
          name="modals/take-test"
          options={{ presentation: 'modal' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="auto" />
          <AppRoot />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
