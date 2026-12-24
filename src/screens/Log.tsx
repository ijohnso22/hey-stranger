import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { inPreviewFrame } from '../services/platform';
import { Feather } from '@expo/vector-icons';
import { useStore } from '../data/store';
import { Outcome } from '../domain/types';
import { extractSuggestions, Suggestion } from '../domain/extract';
import { addDays, dateLabel } from '../domain/time';
import { Btn, Chips, Field, Header, Screen, Section, T } from '../ui/kit';
import { useTheme } from '../theme/theme';
import { success } from '../services/haptics';
import { ScreenProps } from '../nav';

const OUTCOMES: { label: string; value: Outcome }[] = [
  { label: 'We talked', value: 'talked' }, { label: 'Left a voicemail', value: 'voicemail' }, { label: 'No answer', value: 'no_answer' },
  { label: 'Sent a message', value: 'message' }, { label: 'Met in person', value: 'in_person' }, { label: 'Didn’t reach out', value: 'didnt' },
];
const DURATIONS = [5, 10, 15, 20, 30, 45, 60, 90];
const KIND = { event: 'Date to remember', topic: 'Ask next time', fact: 'Detail' } as const;

export default function Log({ navigation, route }: ScreenProps<'Log'>) {
  const t = useTheme();
  const s = useStore();
  const { personId, via, startedAt, interactionId, preset } = route.params;
  const person = s.people.find((p) => p.id === personId);
  const editing = s.interactions.find((i) => i.id === interactionId);
  const elapsed = startedAt ? Math.round((Date.now() - startedAt) / 60_000) : 0;
  const guess = elapsed >= 2 ? DURATIONS.reduce((a, b) => (Math.abs(b - elapsed) < Math.abs(a - elapsed) ? b : a)) : undefined;

  const [outcome, setOutcome] = useState<Outcome | undefined>(editing?.outcome ?? preset ?? (via === 'text' ? 'message' : undefined));
  const [duration, setDuration] = useState<number | undefined>(editing?.durationMin ?? guess);
  const [note, setNote] = useState(editing?.note ?? '');
  const [when, setWhen] = useState(0); // days ago, for conversations logged after the fact
  const [found, setFound] = useState<(Suggestion & { on: boolean })[] | null>(null);
  const [followUp, setFollowUp] = useState<number | undefined>();
  const conversation = outcome === 'talked' || outcome === 'in_person';
  const hasNote = useMemo(() => note.trim().length > 12, [note]);

  if (!person) return <Screen><Header onBack={navigation.goBack} backIcon="x" /><T>That person is no longer in your list.</T></Screen>;

  const save = () => {
    if (!outcome) return;
    const at = editing ? editing.at : addDays(new Date(), -when).toISOString();
    const body = { outcome, durationMin: conversation ? duration : undefined, note: note.trim() || undefined };
    if (editing) s.updateInteraction(editing.id, body);
    else if (outcome !== 'didnt') s.log({ personId, at, ...body });
    const picked = (found ?? []).filter((f) => f.on);
    const facts = picked.filter((f) => f.kind === 'fact').map((f) => f.text);
    const topics = picked.filter((f) => f.kind === 'topic').map((f) => f.text);
    // Having talked, the old "something to ask" has served its purpose unless the user kept it.
    if (facts.length || topics.length || (conversation && !editing)) {
      s.updatePerson(personId, { facts: [...facts, ...person.facts].slice(0, 12), topics: conversation && !editing ? topics : [...topics, ...person.topics], snoozedUntil: undefined });
    }
    picked.filter((f) => f.kind === 'event' && f.date).forEach((f) => s.addEvent({ personId, title: f.text, date: f.date!.toISOString(), approx: f.approx }));
    if (followUp) s.addEvent({ personId, title: `Follow up with ${person.firstName}`, date: addDays(new Date(), followUp).toISOString() });
    if (conversation && !editing) s.events.filter((e) => e.personId === personId && new Date(e.date) < new Date() && !e.done).forEach((e) => s.updateEvent(e.id, { done: true }));
    if (outcome === 'didnt' && !editing) s.snooze(personId, 1);
    success();
    navigation.goBack();
  };

  return (
    <Screen footer={<Btn title={editing ? 'Save changes' : outcome === 'didnt' ? 'Okay — maybe tomorrow' : 'Save'} disabled={!outcome} onPress={save} />}>
      <Header onBack={navigation.goBack} backIcon="x" />
      <T v="title" accessibilityRole="header">{editing ? `Edit conversation with ${person.firstName}` : via ? `Did you reach ${person.firstName}?` : `You and ${person.firstName}`}</T>
      {!editing && via && <T v="caption" style={{ marginTop: 6 }}>{inPreviewFrame ? 'Preview: no call or text was actually placed. On your phone this screen is waiting when you hang up.' : 'Only you can say — the app can’t see your calls or messages.'}</T>}
      <Section>
        <Chips options={OUTCOMES} value={outcome} onChange={setOutcome} />
      </Section>

      {!editing && !via && outcome && outcome !== 'didnt' && (
        <Section label="When">
          <Chips options={[{ label: 'Today', value: 0 }, { label: 'Yesterday', value: 1 }, { label: 'A few days ago', value: 3 }, { label: 'Last week', value: 7 }]} value={when} onChange={setWhen} />
        </Section>
      )}

      {conversation && (
        <Section label="About how long?">
          <Chips options={DURATIONS.map((d) => ({ label: d >= 60 ? `${d / 60 === 1.5 ? '1½' : d / 60} h` : `${d}`, value: d }))} value={duration} onChange={(d) => setDuration(d === duration ? undefined : d)} />
          <T v="caption" style={{ marginTop: 8 }}>Optional. Helps “I’ve Got Time” learn who fits a short break and who needs an hour.</T>
        </Section>
      )}

      {outcome && outcome !== 'didnt' && outcome !== 'no_answer' && (
        <Section label={conversation ? 'What did you talk about?' : 'Anything to remember?'}>
          <Field label="" accessibilityLabel="Notes" multiline value={note} onChangeText={(v) => { setNote(v); setFound(null); }}
            placeholder="Optional. Type, or tap the microphone on your keyboard to dictate." />
          {hasNote && !found && <Btn small kind="secondary" icon="list" title="Pull out things to remember" onPress={() => setFound(extractSuggestions(note, new Date()).map((f) => ({ ...f, on: true })))} style={{ alignSelf: 'flex-start', marginTop: -6 }} />}
          {found && (
            <View style={{ marginTop: -4 }}>
              <T v="caption" style={{ marginBottom: 4 }}>{found.length ? 'Found in your note, on this device. Untick anything you don’t want kept.' : 'Nothing specific stood out. Your note is still saved.'}</T>
              {found.map((f, i) => (
                <Pressable key={i} accessibilityRole="checkbox" accessibilityState={{ checked: f.on }} onPress={() => setFound(found.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}
                  style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line, alignItems: 'flex-start' }}>
                  <Feather name={f.on ? 'check-square' : 'square'} size={20} color={f.on ? t.accent : t.inkFaint} style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <T>{f.text}</T>
                    <T v="caption">{KIND[f.kind]}{f.date ? ` · ${f.approx ? 'around ' : ''}${dateLabel(f.date)}` : ''}</T>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </Section>
      )}

      {outcome && outcome !== 'didnt' && (
        <Section label="Check back in">
          <Chips options={[{ label: 'In a week', value: 7 }, { label: '2 weeks', value: 14 }, { label: 'A month', value: 30 }]} value={followUp} onChange={(v) => setFollowUp(v === followUp ? undefined : v)} />
        </Section>
      )}
    </Screen>
  );
}
