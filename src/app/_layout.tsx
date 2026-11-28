import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppStoreProvider } from '../state/AppStore';
import { colors } from '../ui/theme';

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
          headerBackTitle: 'Atrás',
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ title: 'Registro de donador' }} />
        <Stack.Screen name="questionnaire" options={{ title: 'Cuestionario' }} />
        <Stack.Screen name="compatibility" options={{ title: 'Compatibilidad' }} />
        <Stack.Screen name="request/[id]" options={{ title: 'Seguimiento' }} />
        <Stack.Screen name="request/new" options={{ title: 'Nueva solicitud' }} />
      </Stack>
    </AppStoreProvider>
  );
}
