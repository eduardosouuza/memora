import { relativeLuminance } from '@memora/ui/tokens';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ptBR } from '../src/i18n';
import { useAppColors } from '../src/design';
import { ExperienceProvider, useExperience } from '../src/experience/state';
import { Loading } from '../src/experience/ui';
import { AuthProvider } from '../src/auth/provider';
import { AccountLifecycle } from '../src/account/lifecycle';
import { UploadLifecycle } from '../src/upload/lifecycle';

export default function RootLayout() {
  return <ExperienceProvider><AuthProvider><AccountLifecycle /><UploadLifecycle /><Navigator /></AuthProvider></ExperienceProvider>;
}

function Navigator() {
  const colors = useAppColors();
  const { ready } = useExperience();
  if (!ready) return <Loading />;
  return (
    <>
      <StatusBar style={relativeLuminance(colors.background) < 0.179 ? 'light' : 'dark'} />
      <Stack screenOptions={{ title: ptBR.appName, headerShadowVisible: false, headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.textPrimary, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="memory/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="source/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="note" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="account" options={{ headerShown: false }} />
        <Stack.Screen name="privacy" options={{ headerShown: false }} />
        <Stack.Screen name="capture" options={{ title: 'Gravar', presentation: 'fullScreenModal', headerShown: false, gestureEnabled: false }} />
      </Stack>
    </>
  );
}
