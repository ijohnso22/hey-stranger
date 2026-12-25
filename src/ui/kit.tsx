import React from 'react';
import { Image, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../theme/theme';
import { tap } from '../services/haptics';
import { Person } from '../domain/types';

type Variant = 'display' | 'title' | 'heading' | 'quote' | 'body' | 'label' | 'caption';
const SIZES: Record<Variant, TextStyle> = {
  display: { fontSize: 40, lineHeight: 44, letterSpacing: -0.6 },
  title: { fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  quote: { fontSize: 21, lineHeight: 29 },
  body: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 11.5, lineHeight: 16, letterSpacing: 1.3, fontWeight: '600', textTransform: 'uppercase' },
  caption: { fontSize: 13.5, lineHeight: 19 },
};

export function T({ v = 'body', color, style, ...rest }: TextProps & { v?: Variant; color?: string }) {
  const t = useTheme();
  const family = v === 'display' || v === 'title' ? t.serif : v === 'quote' ? t.serifItalic : undefined;
  const fallbackWeight: TextStyle = !family && (v === 'display' || v === 'title') ? { fontWeight: '300' } : !family && v === 'quote' ? { fontStyle: 'italic' } : {};
  const defaultColor = v === 'label' ? t.inkFaint : v === 'caption' ? t.inkSoft : t.ink;
  return <Text maxFontSizeMultiplier={v === 'display' ? 1.3 : 1.8} {...rest} style={[SIZES[v], { color: color ?? defaultColor, fontFamily: family }, fallbackWeight, style]} />;
}

export function Btn({ title, onPress, kind = 'primary', icon, disabled, style, small, label }: {
  title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'quiet'; icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean; label?: string;
}) {
  const t = useTheme();
  const fg = kind === 'primary' ? t.onAccent : kind === 'secondary' ? t.accent : t.inkSoft;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { tap(); onPress(); }}
      hitSlop={kind === 'quiet' ? 8 : 0}
      style={({ pressed }) => [
        { minHeight: small ? 40 : 52, borderRadius: 12, paddingHorizontal: kind === 'quiet' ? 2 : small ? 14 : 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        kind === 'primary' && { backgroundColor: t.accent },
        kind === 'secondary' && { backgroundColor: t.tint },
        style,
      ]}
    >
      {icon && <Feather name={icon} size={small ? 15 : 17} color={fg} />}
      <Text maxFontSizeMultiplier={1.5} style={{ color: fg, fontSize: small ? (kind === 'quiet' ? 13.5 : 14.5) : 16, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ title, selected, onPress, style }: { title: string; selected?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{ minHeight: 40, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', borderWidth: 1, borderColor: selected ? t.accent : t.line, backgroundColor: selected ? t.accent : 'transparent', opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Text maxFontSizeMultiplier={1.5} style={{ color: selected ? t.onAccent : t.ink, fontSize: 14.5, fontWeight: '500' }}>{title}</Text>
    </Pressable>
  );
}
export function Chips<V extends string | number>({ options, value, onChange }: { options: { label: string; value: V }[]; value: V | undefined; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => <Chip key={String(o.value)} title={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />)}
    </View>
  );
}

export function Avatar({ person, size = 48 }: { person: Pick<Person, 'firstName' | 'lastName' | 'photoUri'>; size?: number }) {
  const t = useTheme();
  const initials = `${person.firstName?.[0] ?? ''}${person.lastName?.[0] ?? ''}`.toUpperCase() || '·';
  if (person.photoUri) return <Image source={{ uri: person.photoUri }} accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.tint, alignItems: 'center', justifyContent: 'center' }}>
      <Text allowFontScaling={false} style={{ color: t.accent, fontSize: size * 0.38, fontFamily: t.serifMedium, fontWeight: t.serifMedium ? undefined : '500' }}>{initials}</Text>
    </View>
  );
}

export function Screen({ children, scroll = true, pad = 24, top = true, footer }: { children: React.ReactNode; scroll?: boolean; pad?: number; top?: boolean; footer?: React.ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const inner = { paddingHorizontal: pad, paddingTop: (top ? insets.top : 0) + 16, paddingBottom: 40, width: '100%', maxWidth: 560, alignSelf: 'center' } as const;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={inner} showsVerticalScrollIndicator={false}>{children}</ScrollView>
      ) : (
        <View style={[inner, { flex: 1 }]}>{children}</View>
      )}
      {footer && <View style={{ paddingHorizontal: pad, paddingTop: 12, paddingBottom: insets.bottom + 16, backgroundColor: t.bg, borderTopWidth: 1, borderTopColor: t.line, width: '100%', maxWidth: 560, alignSelf: 'center' }}>{footer}</View>}
    </View>
  );
}

export function Field({ label, hint, ...rest }: TextInputProps & { label: string; hint?: string }) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 18 }}>
      {!!label && <T v="label" style={{ marginBottom: 6 }}>{label}</T>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={t.inkFaint}
        {...rest}
        style={[{ minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: t.ink }, rest.multiline && { minHeight: 96, textAlignVertical: 'top' }, rest.style]}
      />
      {hint && <T v="caption" style={{ marginTop: 6 }}>{hint}</T>}
    </View>
  );
}

export function Section({ label, children, style }: { label?: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 28 }, style]}>
      {label && <T v="label" style={{ marginBottom: 10 }}>{label}</T>}
      {children}
    </View>
  );
}

export function Row({ title, sub, right, onPress, left, danger }: { title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; left?: React.ReactNode; danger?: boolean }) {
  const t = useTheme();
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: t.line, minHeight: 56 }}>
      {left}
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '500' }} color={danger ? '#B4412F' : undefined}>{title}</T>
        {sub ? <T v="caption" style={{ marginTop: 1 }}>{sub}</T> : null}
      </View>
      {right ?? (onPress ? <Feather name="chevron-right" size={18} color={t.inkFaint} /> : null)}
    </View>
  );
  if (!onPress) return body;
  return <Pressable accessibilityRole="button" onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>{body}</Pressable>;
}

export function Header({ title, onBack, right, backIcon = 'chevron-left' }: { title?: string; onBack?: () => void; right?: React.ReactNode; backIcon?: keyof typeof Feather.glyphMap }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, marginBottom: 12, marginLeft: -8 }}>
      {onBack && (
        <Pressable accessibilityRole="button" accessibilityLabel={backIcon === 'x' ? 'Close' : 'Back'} onPress={onBack} hitSlop={10} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Feather name={backIcon} size={24} color={t.ink} />
        </Pressable>
      )}
      <T v="heading" style={{ flex: 1, marginLeft: onBack ? 0 : 8 }} numberOfLines={1}>{title ?? ''}</T>
      {right}
    </View>
  );
}

export function IconBtn({ icon, onPress, label, color }: { icon: keyof typeof Feather.glyphMap; onPress: () => void; label: string; color?: string }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} hitSlop={6} style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Feather name={icon} size={20} color={color ?? t.inkSoft} />
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => { tap(); onChange(!value); }} style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: value ? t.accent : t.line, padding: 3, alignItems: value ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: value ? t.onAccent : t.surface }} />
    </Pressable>
  );
}

export const LAST_METHODS = [{ label: 'Call', value: 'call' as const }, { label: 'Text', value: 'text' as const }, { label: 'In person', value: 'in_person' as const }];
