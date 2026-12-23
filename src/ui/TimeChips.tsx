import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTheme } from '../theme/theme';
import { T, Btn, IconBtn } from './kit';
import { tap } from '../services/haptics';
import { minutesLabel } from '../domain/time';

export const TIME_OPTIONS: { label: string; minutes: number; roadTrip?: boolean }[] = [
  { label: '5 min', minutes: 5 }, { label: '10 min', minutes: 10 }, { label: '15 min', minutes: 15 }, { label: '20 min', minutes: 20 },
  { label: '30 min', minutes: 30 }, { label: '1 hour', minutes: 60 }, { label: 'Road trip', minutes: 120, roadTrip: true },
];

/** The signature control: "I've got ___". Horizontal so it sits high on Home without pushing the person down. */
export function TimeChips({ onPick, selected, roadTrip }: { onPick: (minutes: number, roadTrip: boolean) => void; selected?: number; roadTrip?: boolean }) {
  const t = useTheme();
  const [custom, setCustom] = useState<number | null>(null);
  const chip = (label: string, active: boolean, onPress: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={`I've got ${label}`} accessibilityState={{ selected: active }} onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 10, justifyContent: 'center', backgroundColor: active ? t.accent : t.surface, opacity: pressed ? 0.7 : 1 })}>
      <Text maxFontSizeMultiplier={1.4} style={{ color: active ? t.onAccent : t.ink, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  const isPreset = TIME_OPTIONS.some((o) => o.minutes === selected && !!o.roadTrip === !!roadTrip);
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
        {TIME_OPTIONS.map((o) => chip(o.label, selected === o.minutes && !!o.roadTrip === !!roadTrip, () => { setCustom(null); onPick(o.minutes, !!o.roadTrip); }))}
        {chip(selected && !isPreset && custom === null ? minutesLabel(selected) : 'Custom', custom !== null || (!!selected && !isPreset), () => setCustom(selected ?? 45))}
      </ScrollView>
      {custom !== null && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 }}>
          <IconBtn icon="minus" label="Five minutes less" onPress={() => setCustom(Math.max(5, custom - (custom > 60 ? 15 : 5)))} color={t.ink} />
          <T v="title" style={{ minWidth: 104, textAlign: 'center' }} accessibilityLiveRegion="polite">{minutesLabel(custom)}</T>
          <IconBtn icon="plus" label="Five minutes more" onPress={() => setCustom(Math.min(480, custom + (custom >= 60 ? 15 : 5)))} color={t.ink} />
          <View style={{ flex: 1 }} />
          <Btn small title="Find people" onPress={() => { const m = custom; setCustom(null); onPick(m, false); }} />
        </View>
      )}
    </View>
  );
}
