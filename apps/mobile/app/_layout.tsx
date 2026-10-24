import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ptBR } from '../src/i18n';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ title: ptBR.appName }} />
    </>
  );
}
