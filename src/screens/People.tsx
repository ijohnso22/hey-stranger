import React, { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ctxFrom, useStore } from '../data/store';
import { buildStates, PersonState } from '../domain/recommend';
import { approxSince, cadenceLabel } from '../domain/time';
import { Avatar, Btn, IconBtn, Row, Screen, T } from '../ui/kit';
import { useTheme } from '../theme/theme';
import { contactsSupported, pickContact } from '../services/contacts';
import { notify } from '../services/comms';
import { Routes } from '../nav';

export function sinceLine(s: PersonState): string {
  if (s.person.status !== 'active') return s.person.status === 'paused' ? 'Paused' : 'Archived';
  const since = s.daysSince === null ? 'No conversation logged' : s.daysSince === 0 ? 'Today' : s.approx ? approxSince(s.daysSince) : `${s.daysSince} day${s.daysSince === 1 ? '' : 's'}`;
  return `${since} · ${cadenceLabel(s.person.cadenceDays)}`;
}

export async function importContact(nav: NativeStackNavigationProp<Routes>, existing: { firstName: string; lastName?: string; phone?: string }[]) {
  const c = await pickContact();
  if (c === 'denied') return notify('Contacts are off', 'You can still add people by hand, or allow contact access in Settings.');
  if (!c) return;
  const digits = (x?: string) => (x ?? '').replace(/\D/g, '').slice(-10);
  const dupe = existing.find((p) => (c.phone && digits(p.phone) === digits(c.phone)) || `${p.firstName} ${p.lastName ?? ''}`.trim().toLowerCase() === `${c.firstName} ${c.lastName ?? ''}`.trim().toLowerCase());
  if (dupe) return notify(`${c.firstName} is already here`, 'Open their profile to make changes.');
  nav.navigate('EditPerson', { prefill: c });
}

export default function People() {
  const t = useTheme();
  const nav = useNavigation<NativeStackNavigationProp<Routes>>();
  const s = useStore();
  const [q, setQ] = useState('');
  const states = useMemo(() => buildStates(ctxFrom(s)), [s.people, s.interactions, s.events]);
  const groups = useMemo(() => {
    const match = states.filter((x) => `${x.person.firstName} ${x.person.lastName ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
    const active = match.filter((x) => x.person.status === 'active');
    const out = s.circles.map((c) => ({ name: c.name, items: active.filter((x) => x.person.circleId === c.id) }));
    out.push({ name: 'No circle', items: active.filter((x) => !s.circles.some((c) => c.id === x.person.circleId)) });
    out.push({ name: 'Paused & archived', items: match.filter((x) => x.person.status !== 'active') });
    return out.filter((g) => g.items.length).map((g) => ({ ...g, items: g.items.sort((a, b) => a.person.firstName.localeCompare(b.person.firstName)) }));
  }, [states, q, s.circles]);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <T v="display" style={{ flex: 1 }} accessibilityRole="header">People</T>
        {contactsSupported && <IconBtn icon="book" label="Choose from your contacts" onPress={() => importContact(nav, s.people)} color={t.ink} />}
        <IconBtn icon="plus" label="Add someone" onPress={() => nav.navigate('EditPerson')} color={t.ink} />
      </View>
      {s.people.length > 6 && (
        <TextInput accessibilityLabel="Search people" value={q} onChangeText={setQ} placeholder="Search" placeholderTextColor={t.inkFaint} clearButtonMode="while-editing"
          style={{ minHeight: 44, borderRadius: 10, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, paddingHorizontal: 14, fontSize: 16, color: t.ink, marginTop: 8 }} />
      )}
      {!s.people.length && (
        <View style={{ marginTop: 32, gap: 12 }}>
          <T color={t.inkSoft}>Nobody here yet. Start with the three people you’d be saddest to drift from.</T>
          <Btn title="Add someone" icon="plus" onPress={() => nav.navigate('EditPerson')} />
          {contactsSupported && <Btn kind="secondary" title="Choose from contacts" onPress={() => importContact(nav, s.people)} />}
        </View>
      )}
      {groups.map((g) => (
        <View key={g.name} style={{ marginTop: 26 }}>
          <T v="label" style={{ marginBottom: 2 }}>{g.name}</T>
          {g.items.map((x) => (
            <Row key={x.person.id} left={<Avatar person={x.person} size={42} />} title={`${x.person.firstName} ${x.person.lastName ?? ''}`} sub={sinceLine(x)}
              right={x.due && x.person.status === 'active' && !x.snoozed ? <View accessibilityLabel="Due" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.accent }} /> : undefined}
              onPress={() => nav.navigate('Person', { id: x.person.id })} />
          ))}
        </View>
      ))}
      {s.people.some((p) => p.isSample) && (
        <T v="caption" color={t.inkFaint} style={{ marginTop: 26 }}>These are fictional sample people. Remove them any time in Settings.</T>
      )}
    </Screen>
  );
}
