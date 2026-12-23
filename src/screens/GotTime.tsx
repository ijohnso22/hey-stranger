import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ctxFrom, useStore } from '../data/store';
import { buildQueue, remainingMinutes, TimeRec } from '../domain/timeFit';
import { minutesLabel, uid } from '../domain/time';
import { Avatar, Btn, Header, IconBtn, Screen, T } from '../ui/kit';
import { TimeChips } from '../ui/TimeChips';
import { useTheme } from '../theme/theme';
import { reach } from '../services/comms';
import { ScreenProps } from '../nav';

const BASIS = { learned: 'based on your past calls', set: 'your estimate', typical: 'a typical catch-up' } as const;

export default function GotTime({ navigation, route }: ScreenProps<'GotTime'>) {
  const t = useTheme();
  const s = useStore();
  const session = s.session;
  const [now, setNow] = useState(() => new Date());
  const [seed, setSeed] = useState(0); // bumps on Shuffle

  // Recalculate whenever we come back to this screen (e.g. after a call and its log).
  useFocusEffect(useCallback(() => { setNow(new Date()); }, []));

  const start = (minutes: number, roadTrip: boolean) => {
    s.set({ session: { id: uid(), totalMin: minutes, startedAt: new Date().toISOString(), roadTrip, queueIds: [], skippedIds: [], doneIds: [] } });
    setNow(new Date());
  };
  useEffect(() => {
    const m = route.params?.minutes;
    if (m) { start(m, !!route.params?.roadTrip); navigation.setParams({ minutes: undefined }); }
  }, [route.params?.minutes]);

  const remaining = session ? remainingMinutes(session.totalMin, new Date(session.startedAt), now) : 0;
  const queue = useMemo(() => {
    if (!session) return null;
    const ctx = ctxFrom(s, now);
    return buildQueue(ctx, remaining, { keepIds: seed ? [] : session.queueIds, excludeIds: [...session.skippedIds, ...session.doneIds], jitter: seed ? 0.9 : 0 });
  }, [session?.id, session?.queueIds.join(), session?.skippedIds.join(), session?.doneIds.join(), remaining, s.people, s.interactions, s.events, seed]);

  // Persist the visible order so skip / replace / reorder survive recalculation and app restarts.
  useEffect(() => {
    if (!session || !queue) return;
    const ids = queue.items.map((i) => i.person.id);
    if (ids.join() !== session.queueIds.join()) s.set({ session: { ...session, queueIds: ids } });
    if (seed) setSeed(0);
  }, [queue]);

  if (!session) {
    return (
      <Screen>
        <Header onBack={navigation.goBack} backIcon="x" />
        <T v="display">I’ve got…</T>
        <T color={t.inkSoft} style={{ marginTop: 10, marginBottom: 24 }}>A coffee break, a walk, a long drive. Pick the time you have and I’ll find the people who fit it.</T>
        <TimeChips onPick={start} />
      </Screen>
    );
  }

  const patch = (p: Partial<typeof session>) => s.set({ session: { ...session, ...p } });
  const items = queue?.items ?? [];
  const bench = queue?.bench ?? [];
  const move = (i: number, dir: -1 | 1) => {
    const ids = items.map((x) => x.person.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    patch({ queueIds: ids });
  };
  const skip = (id: string) => patch({ skippedIds: [...session.skippedIds, id], queueIds: session.queueIds.filter((x) => x !== id) });
  const replace = (i: number) => {
    const ids = items.map((x) => x.person.id);
    const out = ids[i];
    const next = bench.find((b) => b.via === 'call') ?? bench[0];
    if (!next) return skip(out);
    ids[i] = next.person.id;
    patch({ queueIds: ids, skippedIds: [...session.skippedIds, out] });
  };
  const go = async (r: TimeRec, via: 'call' | 'text') => {
    const startedAt = Date.now();
    if (await reach(r.person, via)) {
      patch({ doneIds: [...session.doneIds, r.person.id], queueIds: session.queueIds.filter((x) => x !== r.person.id) });
      navigation.navigate('Log', { personId: r.person.id, via, startedAt });
    }
  };
  const overtime = remaining <= 0;
  const planned = queue?.plannedMin ?? 0;
  const calls = items.filter((i) => i.via === 'call').length;

  return (
    <Screen>
      <Header onBack={navigation.goBack} backIcon="x" right={<Btn small kind="quiet" title="Done" onPress={() => { s.set({ session: null }); navigation.goBack(); }} />} />
      <T v="label" style={{ marginBottom: 6 }}>{session.roadTrip ? 'Road trip' : 'I’ve got time'}</T>
      <T v="display" accessibilityRole="header" accessibilityLiveRegion="polite">
        {overtime ? 'That’s the time you set aside.' : remaining === session.totalMin ? `You’ve got ${minutesLabel(remaining)}.` : `About ${minutesLabel(remaining)} left.`}
      </T>
      <T color={t.inkSoft} style={{ marginTop: 10 }}>
        {overtime ? 'No rush on anything else — whoever’s left will keep. If the conversation is still going, stay in it.'
          : !items.length ? (s.people.length ? 'Nobody fits right now — everyone is caught up, snoozed or asleep.' : 'Add a few people first and I’ll line them up for you.')
          : items.length === 1 ? (items[0].via === 'call' ? `One good fit. About ${minutesLabel(planned)}.` : 'Not enough time for a real call — but enough to say hello.')
          : `${items.length} people fit${calls === items.length ? '' : ' (some by text)'}. About ${minutesLabel(planned)} of conversation.`}
      </T>
      {session.roadTrip && !overtime && (
        <T v="caption" style={{ marginTop: 12 }}>Line this up before you pull out. Place calls through your car’s hands-free system, and log them when you’ve parked.</T>
      )}

      <View style={{ marginTop: 22, marginBottom: 6 }}>
        <TimeChips selected={session.totalMin} roadTrip={session.roadTrip} onPick={start} />
      </View>

      {session.doneIds.length > 0 && (
        <T v="caption" style={{ marginTop: 18 }}>
          Reached out to {session.doneIds.map((id) => s.people.find((p) => p.id === id)?.firstName).filter(Boolean).join(', ')} so far.
        </T>
      )}

      {items.map((r, i) => (
        <View key={r.person.id} style={{ marginTop: 22, paddingTop: 22, borderTopWidth: 1, borderTopColor: t.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar person={r.person} size={i === 0 ? 56 : 44} />
            <View style={{ flex: 1 }}>
              <T v={i === 0 ? 'title' : 'heading'}>{r.person.firstName} {r.person.lastName ?? ''}</T>
              <T v="caption" accessibilityLabel={r.via === 'call' ? `About ${r.estMin} minutes, ${BASIS[r.basis]}` : 'A quick text'}>
                {r.via === 'call' ? `~${minutesLabel(r.estMin)} · ${BASIS[r.basis]}` : 'A quick text · ~5 min'}
              </T>
            </View>
            {items.length > 1 && (
              <View style={{ flexDirection: 'row' }}>
                {i > 0 && <IconBtn icon="arrow-up" label={`Move ${r.person.firstName} earlier`} onPress={() => move(i, -1)} />}
                {i < items.length - 1 && <IconBtn icon="arrow-down" label={`Move ${r.person.firstName} later`} onPress={() => move(i, 1)} />}
              </View>
            )}
          </View>
          {r.reasons.slice(0, 2).map((x) => <T key={x} v="caption" style={{ marginTop: 8 }}>{x}</T>)}
          {r.reminder && <T color={t.inkSoft} style={{ marginTop: 8 }} numberOfLines={3}>{r.reminder}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
            {r.via === 'call'
              ? <Btn small title={`Call ${r.person.firstName}`} icon="phone" kind={i === 0 ? 'primary' : 'secondary'} onPress={() => go(r, 'call')} />
              : <Btn small title={`Text ${r.person.firstName}`} icon="message-circle" kind={i === 0 ? 'primary' : 'secondary'} onPress={() => go(r, 'text')} />}
            {r.via === 'call' && <Btn small title="Text" kind="quiet" onPress={() => go(r, 'text')} label={`Text ${r.person.firstName} instead`} />}
            <View style={{ flex: 1 }} />
            <Btn small kind="quiet" title="Replace" onPress={() => replace(i)} label={`Replace ${r.person.firstName} with someone else`} />
            <Btn small kind="quiet" title="Skip" onPress={() => skip(r.person.id)} label={`Skip ${r.person.firstName}`} />
          </View>
        </View>
      ))}

      <View style={{ marginTop: 30, gap: 10 }}>
        {items.length > 0 && bench.length > 0 && <Btn kind="secondary" icon="shuffle" title="Shuffle" onPress={() => { patch({ queueIds: [] }); setSeed(Date.now()); }} />}
        {overtime && <Btn kind="secondary" title="I have more time" onPress={() => start(30, false)} />}
        {session.skippedIds.length > 0 && <Btn kind="quiet" small title="Bring back skipped people" onPress={() => patch({ skippedIds: [] })} />}
      </View>
      <T v="caption" color={t.inkFaint} style={{ marginTop: 22, textAlign: 'center' }}>
        Estimates learn from the call lengths you confirm. They’re a guide, never a timer.
      </T>
    </Screen>
  );
}
