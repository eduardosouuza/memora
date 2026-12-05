import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CapturePanel } from '../src/capture/CapturePanel';

/** Shared layout; browser capture remains explicitly unavailable. */
export default function CaptureWeb() {
  const insets = useSafeAreaInsets();
  return <CapturePanel web recording={false} elapsed="00:00" top={insets.top} bottom={insets.bottom}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/today')}
    onProfile={() => router.push('/settings')}>

    <StatusBar style="light" />
  </CapturePanel>;
}
