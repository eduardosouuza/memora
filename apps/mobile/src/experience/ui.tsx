import type { ComponentRef, ReactNode, RefObject } from 'react';
import React from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppColors } from '../design';
import { Icon, type IconName } from './Icon';
import { useExperience } from './state';
import type { DemoMemory } from './model';

export function T({ children, muted, title, style, ...props }: TextProps & { muted?: boolean; title?: boolean }) {
  const c = useAppColors();
  return <Text maxFontSizeMultiplier={2} accessibilityRole={title ? 'header' : undefined} style={[{ color: muted ? c.textSecondary : c.textPrimary, fontSize: 15, lineHeight: 23 }, title && { fontSize: 28, lineHeight: 35, fontWeight: '600', letterSpacing: -0.9 }, style]} {...props}>{children}</Text>;
}
export function IconButton({ name, label, onPress, selected = false }: { name: IconName; label: string; onPress: () => void; selected?: boolean }) {
  const c = useAppColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress} hitSlop={8} style={({ pressed }) => ({ minWidth: 48, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: selected || pressed ? c.surface : c.surfaceElevated, borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.9 : 1 })}><Icon name={name} color={c.primary} /></Pressable>;
}
export function Action({ label, onPress, icon, secondary = false, disabled = false }: { label: string; onPress: () => void; icon?: IconName; secondary?: boolean; disabled?: boolean }) {
  const c = useAppColors();
  const scale = React.useRef(new Animated.Value(1)).current;
  function pressIn() { Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40 }).start(); }
  function pressOut() { Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 40 }).start(); }
  return <Animated.View style={{ transform: [{ scale }] }}><Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} onPressIn={pressIn} onPressOut={pressOut} hitSlop={4} style={({ pressed }) => [ui.action, { backgroundColor: disabled ? c.disabledBackground : secondary ? c.surfaceElevated : pressed ? c.primaryPressed : c.primary, borderWidth: secondary ? 1 : 0, borderColor: secondary ? c.border : 'transparent', opacity: pressed && !disabled ? 0.96 : 1 }]}>
    <T style={{ color: disabled ? c.disabledText : secondary ? c.primary : c.textOnPrimary, fontWeight: '600', textAlign: 'center', flexShrink: 1 }}>{label}</T>
    {icon ? <Icon name={icon} color={disabled ? c.disabledText : secondary ? c.primary : c.textOnPrimary} size={20} /> : null}
  </Pressable></Animated.View>;
}
export function Panel({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const c = useAppColors();
  return <View style={[ui.panel, { backgroundColor: c.surfaceElevated, borderColor: c.border }, style]}>{children}</View>;
}
export function AppScreen({ children, title, eyebrow, back = false, footer, scrollRef }: { children: ReactNode; title: string; eyebrow?: string; back?: boolean; footer?: ReactNode; scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null> }) {
  const c = useAppColors();
  const { demo } = useExperience();
  const insets = useSafeAreaInsets();
  const fade = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => { Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [fade]);
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}>
    <Animated.ScrollView ref={scrollRef as never} style={{ opacity: fade }} onContentSizeChange={scrollRef ? () => scrollRef.current?.scrollToEnd({ animated: false }) : undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page, { paddingBottom: Math.max(insets.bottom, 32) }]}>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <View style={{ flex: 1, gap: 5 }}>
          {eyebrow ? <T muted style={ui.eyebrow}>{eyebrow}</T> : null}
          <T title>{title}</T>
        </View>
        {back ? <IconButton name="back" label="Voltar" onPress={() => router.canGoBack() ? router.back() : router.replace('/today')} /> : <IconButton name="settings" label="Abrir ajustes" onPress={() => router.push('/settings')} />}
      </View>
      {demo ? <View style={[ui.demo, { backgroundColor: c.surface }]}><Icon name="sparkle" size={14} color={c.primary} /><T muted style={{ fontSize: 12, lineHeight: 18 }}>Demonstração · dados ilustrativos</T></View> : null}
      {children}
    </Animated.ScrollView>
    {footer}
  </SafeAreaView>;
}
export function Section({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  const c = useAppColors();
  return <View style={[ui.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}><T title style={{ fontSize: 20, lineHeight: 28 }}>{title}</T>{action && onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><T style={{ color: c.primary, fontSize: 13, fontWeight: '600' }}>{action}</T></Pressable> : null}</View>;
}
export function Chips({ values, selected, onSelect }: { values: readonly string[]; selected: string; onSelect: (value: string) => void }) {
  const c = useAppColors();
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
    {values.map((value) => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: selected === value }} onPress={() => onSelect(value)} style={{ minHeight: 44, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24, backgroundColor: selected === value ? c.primary : c.surface, justifyContent: 'center' }}><T style={{ color: selected === value ? c.textOnPrimary : c.textSecondary, fontSize: 13, fontWeight: '500' }}>{value}</T></Pressable>)}
  </ScrollView>;
}
export function MemoryCard({ memory }: { memory: DemoMemory }) {
  const c = useAppColors();
  const scale = React.useRef(new Animated.Value(1)).current;
  function pressIn() { Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, speed: 50 }).start(); }
  function pressOut() { Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50 }).start(); }
  return <Animated.View style={{ transform: [{ scale }] }}><Pressable accessibilityRole="button" accessibilityLabel={`${memory.title}. ${memory.category}. Abrir memória de exemplo.`} onPress={() => router.push({ pathname: '/memory/[id]', params: { id: memory.id } })} onPressIn={pressIn} onPressOut={pressOut} hitSlop={4} style={({ pressed }) => [ui.panel, { gap: 14, backgroundColor: pressed ? c.surface : c.surfaceElevated, borderColor: c.border, opacity: pressed ? 0.98 : 1 }]}>
    <View style={[ui.row, { justifyContent: 'space-between' }]}><View style={ui.row}><View style={[ui.iconTile, { backgroundColor: c.surface }]}><Icon name={memory.category === 'Ideias' ? 'sparkle' : memory.category === 'Conversas' ? 'mic' : 'note'} color={c.primary} /></View><T muted style={{ fontSize: 12 }}>{memory.category}</T></View><Icon name="chevron" color={c.textSecondary} size={17} /></View>
    <T title style={{ fontSize: 19, lineHeight: 26 }}>{memory.title}</T>
    <T muted numberOfLines={2}>{memory.summary}</T>
    <View style={[ui.row, { justifyContent: 'space-between' }]}><T muted style={{ fontSize: 12 }}>{memory.date}</T><View style={[ui.row, { gap: 5 }]}><Icon name="mic" size={13} color={c.textSecondary} /><T muted style={{ fontSize: 12 }}>{memory.duration}</T></View></View>
  </Pressable></Animated.View>;
}
export function Empty({ title, body, icon = 'library', action, onPress }: { title: string; body: string; icon?: IconName; action?: string; onPress?: () => void }) {
  const c = useAppColors();
  return <Panel style={{ paddingVertical: 36, alignItems: 'center', gap: 16 }}><View style={[ui.emptyIcon, { backgroundColor: c.surface }]}><Icon name={icon} color={c.primary} size={30} /></View><T title style={{ fontSize: 22, lineHeight: 29, textAlign: 'center' }}>{title}</T><T muted style={{ textAlign: 'center', maxWidth: 360 }}>{body}</T>{action && onPress ? <Action label={action} onPress={onPress} /> : null}</Panel>;
}
export function Loading() { const c = useAppColors(); return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}><ActivityIndicator accessibilityLabel="Preparando a Memora" color={c.primary} /></View>; }
export const ui = StyleSheet.create({
  page: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 24, gap: 22, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: { fontSize: 11, lineHeight: 17, letterSpacing: 1.8, fontWeight: '600' },
  panel: { padding: 22, borderRadius: 24, borderWidth: 1, gap: 16 },
  action: { minHeight: 54, paddingHorizontal: 22, paddingVertical: 14, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  demo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  iconTile: { width: 40, height: 40, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  emptyIcon: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
