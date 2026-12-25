import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ctxFrom, useStore } from '../data/store';
import { buildStates, pick, PersonState, selectable } from '../domain/recommend';
import { remindersFor } from '../domain/starters';
import { approxSince, dateLabel, lastVerb } from '../domain/time';
import { Avatar, Btn, Screen, T } from '../ui/kit';
import { TimeChips } from '../ui/TimeChips';
import { useTheme } from '../theme/theme';
import { reach } from '../services/comms';
import { settle } from '../services/haptics';
import { Routes } from '../nav';
import { BRAND } from '../config/brand';

function greeting(name: string, now: Date) {
  const h = now.getHours();
  const part = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return name ? `${part}, ${name}` : part;
}

export default function Home() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<Routes>>();
  const s = useStore();
  const [now, setNow] = useState(() => new Date());
  const [seen, setSeen] = useState<string[]>([]);
  const [flicker, setFlicker] = useState<string | null>(null);
  const [empty, setEmpty] = useState<'no_people' | 'all_resting' | 'none_due' | null>(null);
  const fade = useRef(new Animated.Value(1)).current;
  const rise = useRef(new Animated.Value(0)).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useFocusEffect(useCallback(() => { setNow(new Date()); }, []));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ctx = useMemo(() => ctxFrom(s, now), [s.people, s.interactions, s.events, s.recentPickIds, now]);
  const states = useMemo(() => buildStates(ctx), [ctx]);
  const current: PersonState | null = useMemo(() => {
    const st = states.find((x) => x.person.id === s.featuredId);
    return st && selectable(st) ? st : null;
  }, [states, s.featuredId]);

  const choose = useCallback((opts: { early?: boolean; exclude?: string[]; surprise?: boolean }) => {
    const r = pick(ctx, { mode: opts.surprise ? 'random' : s.settings.mode, circleId: s.settings.modeCircleId, allowEarly: opts.early, excludeIds: opts.exclude });
    if (r.state) { setEmpty(null); s.feature(r.state.person.id); } else { setEmpty(r.why); s.feature(null); }
    return r.state;
  }, [ctx, s.settings.mode, s.settings.modeCircleId]);

  // First load / after the featured person stops being eligible (just contacted, snoozed, removed).
  useEffect(() => { if (s.hydrated && !current && !flicker) choose({}); }, [s.hydrated, current, s.people.length]);

  /** A short, calm reveal: a few names drift past, then the choice settles. Skipped entirely with Reduce Motion. */
  const reveal = (opts: { early?: boolean; exclude?: string[]; surprise?: boolean }) => {
    const pool = states.filter(selectable).map((x) => x.person.firstName);
    const land = () => {
      setFlicker(null);
      const got = choose(opts);
      if (got) settle();
      fade.setValue(0); rise.setValue(t.reduceMotion ? 0 : 10);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: t.reduceMotion ? 150 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(rise, { toValue: 0, duration: t.reduceMotion ? 0 : 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    };
    if (t.reduceMotion || pool.length < 3) return land();
    const names = [...pool].sort(() => Math.random() - 0.5).slice(0, 4);
    const gaps = [0, 130, 290, 480];
    names.forEach((n, i) => timers.current.push(setTimeout(() => setFlicker(n), gaps[i])));
    timers.current.push(setTimeout(land, 720));
  };

  const someoneElse = () => { const ex = current ? [...seen, current.person.id] : seen; setSeen(ex); reveal({ early: empty === 'none_due' || !current?.due, exclude: ex }); };
  const go = async (via: 'call' | 'text') => {
    if (!current) return;
    const startedAt = Date.now();
    if (await reach(current.person, via)) nav.navigate('Log', { personId: current.person.id, via, startedAt });
  };

  const header = (
    <View style={{ marginBottom: 26 }}>
      <T v="caption" style={{ marginBottom: 14 }}>{greeting(s.name, now)}</T>
      <View style={{ backgroundColor: t.tint, borderRadius: 18, padding: 20, paddingBottom: 18 }}>
        <T v="title" accessibilityRole="header">I’ve got<T v="title" color={t.inkFaint}> …</T></T>
        <T v="caption" style={{ marginTop: 2, marginBottom: 14 }}>Tell me how long. I’ll tell you who.</T>
        <TimeChips onPick={(minutes, roadTrip) => nav.navigate('GotTime', { minutes, roadTrip })} />
      </View>
    </View>
  );

  if (flicker) {
    return (
      <Screen>
        {header}
        <View style={{ height: 300, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Choosing someone">
          <T v="display" color={t.inkFaint}>{flicker}</T>
        </View>
      </Screen>
    );
  }

  if (!current) {
    const none = empty === 'no_people' || s.people.length === 0;
    return (
      <Screen>
        {header}
        <View style={{ paddingTop: 24 }}>
          <T v="display">{none ? 'Who do you miss?' : empty === 'all_resting' ? 'Nobody to nudge right now.' : 'You’re all caught up.'}</T>
          <T style={{ marginTop: 14 }} color={t.inkSoft}>
            {none ? 'Add a few people you don’t want to lose touch with. Three is plenty to start.'
              : empty === 'all_resting' ? 'Everyone is snoozed, paused or freshly caught up with. That’s a good place to be.'
              : 'No one is due yet. If you feel like it, you can still reach out early.'}
          </T>
          <View style={{ marginTop: 28, gap: 10 }}>
            {none ? <Btn title="Add someone" icon="plus" onPress={() => nav.navigate('EditPerson')} />
              : empty === 'none_due' ? <Btn title="Pick someone anyway" onPress={() => reveal({ early: true })} /> : null}
          </View>
        </View>
      </Screen>
    );
  }

  const p = current.person;
  const circle = s.circles.find((c) => c.id === p.circleId)?.name;
  const reminders = remindersFor(current, now);
  const d = current.daysSince;
  return (
    <Screen>
      {header}
      <Animated.View style={{ opacity: fade, transform: [{ translateY: rise }] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <Avatar person={p} size={60} />
          <View style={{ flex: 1 }}>
            {circle && <T v="label">{circle}</T>}
            {current.lastContactAt && <T v="caption" style={{ marginTop: 2 }}>{lastVerb(current.lastMethod)} {current.approx ? 'around ' : ''}{dateLabel(current.lastContactAt, now)}</T>}
          </View>
        </View>
        <T v="display" accessibilityRole="header">{p.firstName} {p.lastName ?? ''}</T>
        <T v="title" color={t.accent} style={{ marginTop: 6 }}>
          {d === null ? 'No conversation logged yet.' : d === 0 ? 'You spoke today.' : current.approx ? `It’s been ${approxSince(d)}.` : `It’s been ${d} day${d === 1 ? '' : 's'}.`}
        </T>
        {!current.due && <T v="caption" style={{ marginTop: 6 }}>Not due yet — an early hello never hurts.</T>}

        {reminders.map((r, i) => (
          <View key={i} style={{ marginTop: 24 }}>
            <T v="label" style={{ marginBottom: 6 }}>{r.label}</T>
            {r.quote ? <T v="quote">“{r.text}”</T> : <T color={t.inkSoft}>{r.text}</T>}
          </View>
        ))}

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 32 }}>
          <Btn title={`Call ${p.firstName}`} icon="phone" onPress={() => go('call')} style={{ flex: 1.6 }} />
          <Btn title="Text" icon="message-circle" kind="secondary" onPress={() => go('text')} style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, flexWrap: 'wrap' }}>
          <Btn small kind="quiet" title="Someone else" onPress={someoneElse} />
          <Btn small kind="quiet" title="Remind me later" onPress={() => { s.snooze(p.id, 1); setSeen([...seen, p.id]); reveal({ exclude: [...seen, p.id] }); }} />
          <Btn small kind="quiet" title="We already spoke" onPress={() => nav.navigate('Log', { personId: p.id, preset: 'talked' })} />
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: t.line, marginTop: 22, paddingTop: 8, alignItems: 'center' }}>
          <Btn kind="quiet" icon="shuffle" title="Surprise me" onPress={() => reveal({ early: true, surprise: true, exclude: [p.id] })} />
        </View>
        <T v="caption" color={t.inkFaint} style={{ textAlign: 'center', marginTop: 18 }}>{BRAND.slogan}</T>
      </Animated.View>
    </Screen>
  );
}
