import { Tabs, router } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppColors } from '../../src/design';
import { Icon } from '../../src/experience/Icon';

export const unstable_settings = { initialRouteName: 'today' };

export default function TabLayout() {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  return <Tabs backBehavior="history" screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true, tabBarActiveTintColor: c.primary, tabBarInactiveTintColor: c.textSecondary, tabBarLabelPosition: 'below-icon', tabBarLabelStyle: { fontSize: 11, fontWeight: '500' }, tabBarStyle: { backgroundColor: c.surfaceElevated, borderTopColor: c.border, height: 72 + Math.max(insets.bottom, 8) + (fontScale > 1.3 ? 16 : 0), paddingTop: 10, paddingBottom: Math.max(insets.bottom, 8) } }}>
    <Tabs.Screen name="today" options={{ title: 'Início', tabBarIcon: ({ focused }) => <Icon name="home" color={focused ? c.primary : c.textSecondary} /> }} />
    <Tabs.Screen name="memories" options={{ title: 'Memórias', tabBarIcon: ({ focused }) => <Icon name="library" color={focused ? c.primary : c.textSecondary} /> }} />
    <Tabs.Screen name="new" options={{ title: 'Capturar', tabBarAccessibilityLabel: 'Abrir captura de áudio', tabBarIcon: () => <View style={{ width: 46, height: 46, marginTop: -12, borderRadius: 18, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}><Icon name="mic" color={c.textOnPrimary} /></View> }} listeners={{ tabPress: (event) => { event.preventDefault(); router.push('/capture'); } }} />
    <Tabs.Screen name="assistant" options={{ title: 'Assistente', tabBarIcon: ({ focused }) => <Icon name="sparkle" color={focused ? c.primary : c.textSecondary} /> }} />
    <Tabs.Screen name="tasks" options={{ title: 'Tarefas', tabBarIcon: ({ focused }) => <Icon name="tasks" color={focused ? c.primary : c.textSecondary} /> }} />
  </Tabs>;
}
