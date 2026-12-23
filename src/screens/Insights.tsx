import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ctxFrom, useStore } from '../data/store';
import { buildStates } from '../domain/recommend';
import { MEANINGFUL } from '../domain/types';
import { addDays, DAY, dateLabel, relativeDay, startOfDay } from '../domain/time';
import { Avatar, Chips, Row, Screen, Section, T } from '../ui/kit';
import { useTheme } from '../theme/theme';
import { sinceLine } from './People';
import { Routes } from '../nav';

export default function Insights() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<Routes>>();
  const s = useStore();
  const [view, setView] = useState<'orbit' | 'list'>('orbit');
  const now = new Date();
  const states = useMemo(() => buildStates(ctxFrom(s)).filter((x) => x.person.status === 'active'), [s.people, s.interactions, s.events]);
  const real = s.interactions.filter((i) => MEANINGFUL.includes(i.outcome));
  const names = (days: number) => [...new Set(real.filter((i) => now.getTime() - new Date(i.at).getTime() < days * DAY).map((i) => s.people.find((p) => p.id === i.personId)?.firstName).filter(Boolean))] as string[];
  const week = names(7), month = names(30);
  const quiet = states.filter((x) => x.daysSince !== null && x.ratio >= 2).sort((a, b) => b.ratio - a.ratio).slice(0, 5);
  const birthdays = states.filter((x) => x.birthdayInDays !== null && x.birthdayInDays <= 45).sort((a, b) => a.birthdayInDays! - b.birthdayInDays!);
  const upcoming = s.events.filter((e) => !e.done && new Date(e.date) >= startOfDay(now)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);

  // 12 weeks of days; a day is filled when at least one real conversation was logged.
  const start = addDays(startOfDay(now), -(7 * 11 + now.getDay()));
  const counts = new Map<number, number>();
  real.forEach((i) => { const k = startOfDay(new Date(i.at)).getTime(); counts.set(k, (counts.get(k) ?? 0) + 1); });

  // Orbit: people sit nearer the centre the more recently you spoke. Angle is stable per person.
  const SIZE = 300;
  const sorted = [...states].sort((a, b) => (a.daysSince ?? 9999) - (b.daysSince ?? 9999));
  const stat = (n: number, label: string, who: string[]) => (
    <View style={{ flex: 1 }} accessible accessibilityLabel={`${n} ${label}${who.length ? `: ${who.join(', ')}` : ''}`}>
      <T v="display">{n}</T>
      <T v="label" style={{ marginTop: 2 }}>{label}</T>
      {!!who.length && <T v="caption" style={{ marginTop: 6 }} numberOfLines={2}>{who.join(', ')}</T>}
    </View>
  );

  return (
    <Screen>
      <T v="display" accessibilityRole="header">Lately</T>
      {!s.people.length ? <T color={t.inkSoft} style={{ marginTop: 14 }}>Once you’ve added people and logged a conversation or two, this is where you’ll see the shape of it.</T> : (
        <>
          <View style={{ flexDirection: 'row', gap: 20, marginTop: 24 }}>
            {stat(week.length, 'Reached this week', week)}
            {stat(month.length, 'This month', month)}
          </View>

          <Section label="Your circle right now">
            <Chips options={[{ label: 'Orbit', value: 'orbit' as const }, { label: 'List', value: 'list' as const }]} value={view} onChange={setView} />
            {view === 'orbit' ? (
              <View accessible accessibilityLabel={`Orbit view. Closest: ${sorted.slice(0, 3).map((x) => x.person.firstName).join(', ')}. Switch to List for details.`} style={{ width: SIZE, height: SIZE, alignSelf: 'center', marginTop: 18 }}>
                {[1, 0.68, 0.36].map((k) => <View key={k} style={{ position: 'absolute', width: SIZE * k, height: SIZE * k, borderRadius: SIZE, left: (SIZE * (1 - k)) / 2, top: (SIZE * (1 - k)) / 2, borderWidth: 1, borderColor: t.line }} />)}
                <View style={{ position: 'absolute', left: SIZE / 2 - 4, top: SIZE / 2 - 4, width: 8, height: 8, borderRadius: 4, backgroundColor: t.accent }} />
                {sorted.slice(0, 14).map((x, i) => {
                  const d = x.daysSince ?? 400;
                  const r = (0.2 + 0.8 * Math.min(1, Math.log1p(d) / Math.log1p(365))) * (SIZE / 2 - 20);
                  const a = i * 2.39996 + 0.6; // golden angle keeps neighbours apart
                  return (
                    <Pressable key={x.person.id} onPress={() => nav.navigate('Person', { id: x.person.id })} style={{ position: 'absolute', left: SIZE / 2 + Math.cos(a) * r - 17, top: SIZE / 2 + Math.sin(a) * r - 17 }}>
                      <Avatar person={x.person} size={34} />
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={{ marginTop: 8 }}>{sorted.map((x) => <Row key={x.person.id} left={<Avatar person={x.person} size={36} />} title={`${x.person.firstName} ${x.person.lastName ?? ''}`} sub={sinceLine(x)} onPress={() => nav.navigate('Person', { id: x.person.id })} />)}</View>
            )}
            <T v="caption" color={t.inkFaint} style={{ marginTop: 12, textAlign: view === 'orbit' ? 'center' : 'left' }}>Nearer the middle means more recent — not more important. How often you talk isn’t how much someone matters.</T>
          </Section>

          {quiet.length > 0 && (
            <Section label="Gone a little quiet">
              {quiet.map((x) => <Row key={x.person.id} left={<Avatar person={x.person} size={36} />} title={`${x.person.firstName} ${x.person.lastName ?? ''}`} sub={sinceLine(x)} onPress={() => nav.navigate('Person', { id: x.person.id })} />)}
            </Section>
          )}
          {(birthdays.length > 0 || upcoming.length > 0) && (
            <Section label="Coming up">
              {birthdays.map((x) => <Row key={x.person.id} title={`${x.person.firstName}’s birthday`} sub={x.birthdayInDays === 0 ? 'Today' : `${dateLabel(addDays(now, x.birthdayInDays!), now)} · in ${x.birthdayInDays} days`} onPress={() => nav.navigate('Person', { id: x.person.id })} />)}
              {upcoming.map((e) => <Row key={e.id} title={e.title} sub={`${s.people.find((p) => p.id === e.personId)?.firstName ?? ''} · ${relativeDay(new Date(e.date), now)}`} onPress={() => nav.navigate('Person', { id: e.personId })} />)}
            </Section>
          )}

          <Section label="Last 12 weeks">
            <View accessible accessibilityLabel={`${real.filter((i) => new Date(i.at) >= start).length} conversations logged in the last 12 weeks`} style={{ flexDirection: 'row', gap: 4 }}>
              {Array.from({ length: 12 }, (_, w) => (
                <View key={w} style={{ gap: 4, flex: 1 }}>
                  {Array.from({ length: 7 }, (_, d) => {
                    const day = addDays(start, w * 7 + d);
                    const c = counts.get(day.getTime()) ?? 0;
                    return <View key={d} style={{ aspectRatio: 1, borderRadius: 4, backgroundColor: day > now ? 'transparent' : c ? t.accent : t.tint, opacity: c === 1 ? 0.6 : 1 }} />;
                  })}
                </View>
              ))}
            </View>
            <T v="caption" color={t.inkFaint} style={{ marginTop: 10 }}>Days you logged a real conversation. No streaks to keep — quiet weeks are allowed.</T>
          </Section>
        </>
      )}
    </Screen>
  );
}
