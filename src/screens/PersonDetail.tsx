import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ctxFrom, useStore } from '../data/store';
import { buildStates } from '../domain/recommend';
import { estimateDuration } from '../domain/timeFit';
import { addDays, approxSince, cadenceLabel, dateLabel, lastVerb, localTimeLabel, minutesLabel, relativeDay } from '../domain/time';
import { Outcome } from '../domain/types';
import { Avatar, Btn, Field, Header, IconBtn, Row, Screen, Section, T } from '../ui/kit';
import { useTheme } from '../theme/theme';
import { confirm, reach } from '../services/comms';
import { ScreenProps } from '../nav';

const OUT: Record<Outcome, string> = { talked: 'Talked', in_person: 'Met in person', message: 'Message', voicemail: 'Left a voicemail', no_answer: 'No answer', didnt: 'Didn’t reach out' };

export default function PersonDetail({ navigation, route }: ScreenProps<'Person'>) {
  const t = useTheme();
  const s = useStore();
  const now = new Date();
  const state = useMemo(() => buildStates(ctxFrom(s)).find((x) => x.person.id === route.params.id), [s.people, s.interactions, s.events, route.params.id]);
  const [topic, setTopic] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventIn, setEventIn] = useState<number | null>(null);
  if (!state) return <Screen><Header onBack={navigation.goBack} /><T>This person was removed.</T></Screen>;
  const p = state.person;
  const circle = s.circles.find((c) => c.id === p.circleId)?.name;
  const timeline = s.interactions.filter((i) => i.personId === p.id).sort((a, b) => b.at.localeCompare(a.at));
  const events = s.events.filter((e) => e.personId === p.id && !e.done).sort((a, b) => a.date.localeCompare(b.date));
  const est = estimateDuration(p, s.interactions, state.daysSince);
  const theirTime = localTimeLabel(now, p.timeZone);
  const go = async (via: 'call' | 'text') => { const startedAt = Date.now(); if (await reach(p, via)) navigation.navigate('Log', { personId: p.id, via, startedAt }); };
  const details: [string, string | undefined][] = [
    ['Phone', p.phone], ['Lives in', p.location && theirTime ? `${p.location} · ${theirTime} there now` : p.location ?? (theirTime ? `${theirTime} there now` : undefined)],
    ['Birthday', state.birthdayInDays !== null ? `${dateLabel(addDays(now, state.birthdayInDays), now)}${state.birthdayInDays <= 30 ? ` · in ${state.birthdayInDays} days` : ''}` : undefined],
    ['Partner', p.partnerName], ['Children', p.children], ['Work', p.career], ['Interests', p.interests], ['Goals', p.goals], ['Notes', p.notes],
  ];
  const list = (key: 'facts' | 'topics', label: string) => p[key].length > 0 && (
    <Section label={label}>
      {p[key].map((f, i) => (
        <Row key={i} title={f} right={<IconBtn icon="x" label={`Remove: ${f}`} onPress={() => s.updatePerson(p.id, { [key]: p[key].filter((_, j) => j !== i) })} />} />
      ))}
    </Section>
  );

  return (
    <Screen>
      <Header onBack={navigation.goBack} right={<Btn small kind="quiet" title="Edit" onPress={() => navigation.navigate('EditPerson', { id: p.id })} />} />
      <Avatar person={p} size={76} />
      {circle && <T v="label" style={{ marginTop: 16 }}>{circle}</T>}
      <T v="display" accessibilityRole="header" style={{ marginTop: 4 }}>{p.firstName} {p.lastName ?? ''}</T>
      <T v="title" color={t.accent} style={{ marginTop: 6 }}>
        {state.daysSince === null ? 'No conversation logged yet.' : state.daysSince === 0 ? 'You spoke today.' : state.approx ? `It’s been ${approxSince(state.daysSince)}.` : `It’s been ${state.daysSince} days.`}
      </T>
      <T v="caption" style={{ marginTop: 6 }}>
        You’d like to talk {cadenceLabel(p.cadenceDays)} · calls run ~{minutesLabel(est.minutes)}{est.basis === 'learned' ? ` (from ${est.samples} logged)` : ''}
      </T>
      {p.status !== 'active' && <T v="caption" color={t.warm} style={{ marginTop: 6 }}>{p.status === 'paused' ? 'Paused — no reminders until you resume.' : 'Archived — history kept, no reminders.'}</T>}
      {state.snoozed && <T v="caption" color={t.warm} style={{ marginTop: 6 }}>Snoozed until {dateLabel(new Date(p.snoozedUntil!), now)}.</T>}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 22 }}>
        <Btn title="Call" icon="phone" onPress={() => go('call')} style={{ flex: 1 }} />
        <Btn title="Text" icon="message-circle" kind="secondary" onPress={() => go('text')} style={{ flex: 1 }} />
        <Btn title="Log" icon="edit-3" kind="secondary" onPress={() => navigation.navigate('Log', { personId: p.id })} style={{ flex: 1 }} label="Log a conversation" />
      </View>

      {list('topics', 'Ask next time')}
      <Section label={p.topics.length ? undefined : 'Ask next time'} style={p.topics.length ? { marginTop: 12 } : undefined}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="" accessibilityLabel="Something to ask next time" placeholder="Something to ask next time" value={topic} onChangeText={setTopic} /></View>
          <Btn small kind="secondary" title="Add" disabled={!topic.trim()} onPress={() => { s.updatePerson(p.id, { topics: [...p.topics, topic.trim()] }); setTopic(''); }} style={{ minHeight: 48 }} />
        </View>
      </Section>
      {list('facts', 'Worth remembering')}

      <Section label="Coming up" style={{ marginTop: 14 }}>
        {events.map((e) => (
          <Row key={e.id} title={e.title} sub={`${e.approx ? 'Around ' : ''}${dateLabel(new Date(e.date), now)} · ${relativeDay(new Date(e.date), now)}`}
            right={<View style={{ flexDirection: 'row' }}><IconBtn icon="check" label={`Mark done: ${e.title}`} onPress={() => s.updateEvent(e.id, { done: true })} /><IconBtn icon="x" label={`Delete: ${e.title}`} onPress={() => s.deleteEvent(e.id)} /></View>} />
        ))}
        <View style={{ marginTop: 12 }}>
          <Field label="" accessibilityLabel="Life event" placeholder="Interview, surgery, move, baby due…" value={eventTitle} onChangeText={setEventTitle} />
          {!!eventTitle.trim() && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -6 }}>
              {[['Yesterday', -1], ['Today', 0], ['Tomorrow', 1], ['In a week', 7], ['In a month', 30], ['In 3 months', 90]].map(([l, d]) => (
                <Btn key={l} small kind={eventIn === d ? 'primary' : 'secondary'} title={l as string} onPress={() => { s.addEvent({ personId: p.id, title: eventTitle.trim(), date: addDays(now, d as number).toISOString(), approx: (d as number) >= 30 }); setEventTitle(''); setEventIn(null); }} />
              ))}
            </View>
          )}
        </View>
      </Section>

      {details.some(([, v]) => v) && (
        <Section label="About">
          {details.filter(([, v]) => v).map(([k, v]) => <Row key={k} title={v!} sub={k} />)}
        </Section>
      )}

      <Section label="History">
        {!timeline.length && <T color={t.inkSoft}>{p.lastContactAt ? `You told us you ${lastVerb(p.lastContactMethod).toLowerCase().replace('last in touch', 'were last in touch')} ${p.lastContactApprox ? 'around ' : ''}${dateLabel(new Date(p.lastContactAt), now)}. Conversations you log will appear here.` : 'Conversations you log will appear here.'}</T>}
        {timeline.map((i) => (
          <Pressable key={i.id} accessibilityRole="button" accessibilityLabel={`${OUT[i.outcome]}, ${dateLabel(new Date(i.at), now)}. Edit`} onPress={() => navigation.navigate('Log', { personId: p.id, interactionId: i.id })}
            style={{ flexDirection: 'row', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.line }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 8, backgroundColor: i.outcome === 'talked' || i.outcome === 'in_person' ? t.accent : t.line }} />
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '500' }}>{OUT[i.outcome]}{i.durationMin ? ` · ${minutesLabel(i.durationMin)}` : ''}</T>
              <T v="caption">{dateLabel(new Date(i.at), now)}</T>
              {i.note && <T color={t.inkSoft} style={{ marginTop: 6 }}>{i.note}</T>}
            </View>
            <IconBtn icon="trash-2" label="Delete this entry" onPress={() => confirm('Delete this entry?', 'It will be removed from your history.', 'Delete', () => s.deleteInteraction(i.id))} color={t.inkFaint} />
          </Pressable>
        ))}
      </Section>

      <Section>
        {state.snoozed && <Row title="End snooze" onPress={() => s.updatePerson(p.id, { snoozedUntil: undefined })} />}
        {p.status === 'active' && !state.snoozed && <Row title="Snooze for a week" onPress={() => s.snooze(p.id, 7)} />}
        {p.status === 'active'
          ? <><Row title="Pause reminders" sub="Keep everything, stop suggesting them" onPress={() => s.updatePerson(p.id, { status: 'paused' })} /><Row title="Archive" sub="History stays, they leave your lists" onPress={() => s.updatePerson(p.id, { status: 'archived' })} /></>
          : <Row title="Resume" onPress={() => s.updatePerson(p.id, { status: 'active' })} />}
        <Row danger title="Delete permanently" onPress={() => confirm(`Delete ${p.firstName}?`, 'Their profile and all conversation history will be erased from this device. This can’t be undone.', 'Delete', () => { navigation.goBack(); s.deletePerson(p.id); })} />
      </Section>
    </Screen>
  );
}
