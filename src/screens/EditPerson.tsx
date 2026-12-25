import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../data/store';
import { DayPart, Method, Person, Priority } from '../domain/types';
import { addDays } from '../domain/time';
import { Btn, Chips, Chip, Field, Header, LAST_METHODS, Screen, Section, T } from '../ui/kit';
import { useTheme } from '../theme/theme';
import { ScreenProps } from '../nav';

export const CADENCES = [{ label: 'Weekly', value: 7 }, { label: 'Every 2 weeks', value: 14 }, { label: 'Monthly', value: 30 }, { label: 'Every 3 months', value: 90 }, { label: 'Twice a year', value: 180 }, { label: 'Yearly', value: 365 }];
const LAST = [{ label: 'This week', value: 3 }, { label: 'About a month ago', value: 30 }, { label: '~3 months', value: 90 }, { label: '~6 months', value: 180 }, { label: 'A year or more', value: 400 }, { label: 'Not sure', value: -1 }];
const ZONES = [['Eastern', 'America/New_York'], ['Central', 'America/Chicago'], ['Mountain', 'America/Denver'], ['Pacific', 'America/Los_Angeles'], ['London', 'Europe/London'], ['Central Europe', 'Europe/Berlin'], ['India', 'Asia/Kolkata'], ['Sydney', 'Australia/Sydney']];

function validZone(z: string) { try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch { return false; } }
/** Accepts 6/14, 06/14/1990, 1990-06-14. Returns "MM-DD" or "YYYY-MM-DD". */
export function parseBirthday(v: string): string | undefined | null {
  const s = v.trim();
  if (!s) return undefined;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y: string | undefined, mo: number, d: number;
  if (m) { y = m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{4}))?$/))) { mo = +m[1]; d = +m[2]; y = m[3]; }
  else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y ? `${y}-` : ''}${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
const showBirthday = (b?: string) => { if (!b) return ''; const p = b.split('-'); return p.length === 3 ? `${+p[1]}/${+p[2]}/${p[0]}` : `${+p[0]}/${+p[1]}`; };

export default function EditPerson({ navigation, route }: ScreenProps<'EditPerson'>) {
  const t = useTheme();
  const s = useStore();
  const existing = s.people.find((p) => p.id === route.params?.id);
  const [f, setF] = useState<Partial<Person>>(existing ?? { cadenceDays: 30, priority: 'normal', ...route.params?.prefill });
  const [birthday, setBirthday] = useState(showBirthday(f.birthday));
  const [last, setLast] = useState<number | undefined>();
  const [customCadence, setCustomCadence] = useState(CADENCES.some((c) => c.value === f.cadenceDays) ? '' : String(f.cadenceDays ?? ''));
  const [more, setMore] = useState(!!existing);
  const up = (patch: Partial<Person>) => setF((x) => ({ ...x, ...patch }));
  const bday = parseBirthday(birthday);
  const zoneBad = !!f.timeZone && !validZone(f.timeZone);
  const ok = !!f.firstName?.trim() && bday !== null && !zoneBad;

  const save = () => {
    const clean = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() || undefined : v])) as Partial<Person>;
    const body: Partial<Person> = { ...clean, firstName: f.firstName!.trim(), birthday: bday ?? undefined, cadenceDays: Math.max(1, Number(customCadence) || f.cadenceDays || 30) };
    if (last !== undefined) {
      // "Not sure" stores nothing: we would rather say we don't know than invent a date.
      body.lastContactAt = last < 0 ? undefined : addDays(new Date(), -last).toISOString();
      body.lastContactApprox = last >= 0;
      if (last < 0) body.lastContactMethod = undefined;
    }
    if (existing) s.updatePerson(existing.id, body);
    else s.addPerson(body as Person);
    navigation.goBack();
  };
  const toggleAvail = (d: DayPart) => up({ availability: f.availability?.includes(d) ? f.availability.filter((x) => x !== d) : [...(f.availability ?? []), d] });

  return (
    <Screen footer={<Btn title={existing ? 'Save' : `Add ${f.firstName?.trim() || 'person'}`} disabled={!ok} onPress={save} />}>
      <Header onBack={navigation.goBack} backIcon="x" title={existing ? 'Edit' : 'Add someone'} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="First name" value={f.firstName ?? ''} onChangeText={(v) => up({ firstName: v })} autoFocus={!existing && !route.params?.prefill} autoCapitalize="words" /></View>
        <View style={{ flex: 1 }}><Field label="Last name" value={f.lastName ?? ''} onChangeText={(v) => up({ lastName: v })} autoCapitalize="words" /></View>
      </View>
      <Field label="Phone" value={f.phone ?? ''} onChangeText={(v) => up({ phone: v })} keyboardType="phone-pad" hint="Used only to open your phone or messages app when you tap Call or Text." />

      <Section label="How often would you like to talk?" style={{ marginTop: 8 }}>
        <Chips options={CADENCES} value={customCadence ? undefined : f.cadenceDays} onChange={(v) => { up({ cadenceDays: v }); setCustomCadence(''); }} />
        <View style={{ width: 170, marginTop: 12 }}><Field label="Or every … days" value={customCadence} onChangeText={(v) => setCustomCadence(v.replace(/\D/g, ''))} keyboardType="number-pad" /></View>
      </Section>

      {(!existing || !existing.lastContactAt) && (
        <Section label="When did you last really talk?" style={{ marginTop: 6 }}>
          <Chips options={LAST} value={last} onChange={setLast} />
          <T v="caption" style={{ marginTop: 8 }}>A rough guess is fine. It will be shown as approximate.</T>
        </Section>
      )}
      {((last !== undefined && last >= 0) || (last === undefined && !!existing?.lastContactAt)) && (
        <Section label={existing?.lastContactAt && last === undefined ? 'How did you last connect?' : 'How was that?'} style={{ marginTop: 18 }}>
          <Chips options={LAST_METHODS} value={f.lastContactMethod} onChange={(v) => up({ lastContactMethod: v === f.lastContactMethod ? undefined : v })} />
        </Section>
      )}

      <Section label="Circle">
        <Chips options={s.circles.map((c) => ({ label: c.name, value: c.id }))} value={f.circleId} onChange={(v) => up({ circleId: v === f.circleId ? undefined : v })} />
      </Section>

      {!more ? (
        <Pressable accessibilityRole="button" onPress={() => setMore(true)} style={{ paddingVertical: 22 }}>
          <T color={t.accent} style={{ fontWeight: '600' }}>Add more detail (all optional)</T>
        </Pressable>
      ) : (
        <>
          <Section label="How long do your calls usually run?">
            <Chips options={[10, 15, 20, 30, 45, 60].map((m) => ({ label: m === 60 ? '1 hour' : `${m} min`, value: m }))} value={f.typicalMinutes} onChange={(v) => up({ typicalMinutes: v === f.typicalMinutes ? undefined : v })} />
            <T v="caption" style={{ marginTop: 8 }}>Just a starting guess for “I’ve Got Time”. It adjusts as you log real calls.</T>
          </Section>
          <Section label="When are they usually free? (their time)">
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['morning', 'afternoon', 'evening'] as DayPart[]).map((d) => <Chip key={d} title={d[0].toUpperCase() + d.slice(1)} selected={f.availability?.includes(d)} onPress={() => toggleAvail(d)} />)}
            </View>
          </Section>
          <Section label="How much does this one matter right now?">
            <Chips<Priority> options={[{ label: 'A lot', value: 'high' }, { label: 'Normal', value: 'normal' }, { label: 'Light touch', value: 'low' }]} value={f.priority} onChange={(v) => up({ priority: v })} />
          </Section>
          <Section label="Best way to reach them">
            <Chips<Method> options={[{ label: 'Call', value: 'call' }, { label: 'Text', value: 'text' }, { label: 'Video', value: 'video' }, { label: 'In person', value: 'in_person' }]} value={f.preferredMethod} onChange={(v) => up({ preferredMethod: v === f.preferredMethod ? undefined : v })} />
          </Section>
          <Section label="Time zone">
            <Chips options={ZONES.map(([label, value]) => ({ label, value }))} value={f.timeZone} onChange={(v) => up({ timeZone: v === f.timeZone ? undefined : v })} />
            <View style={{ marginTop: 12 }}><Field label="Or type one" value={f.timeZone ?? ''} onChangeText={(v) => up({ timeZone: v.trim() || undefined })} autoCapitalize="none" autoCorrect={false} placeholder="e.g. Asia/Tokyo" hint={zoneBad ? 'That isn’t a time zone this phone recognises.' : 'So nobody gets a call at 3am.'} /></View>
          </Section>
          <View style={{ marginTop: 10 }}>
            <Field label="Location" value={f.location ?? ''} onChangeText={(v) => up({ location: v })} />
            <Field label="Birthday" value={birthday} onChangeText={setBirthday} placeholder="MM/DD or MM/DD/YYYY" keyboardType="numbers-and-punctuation" hint={bday === null ? 'Try a format like 6/14 or 6/14/1990.' : undefined} />
            <Field label="Partner or spouse" value={f.partnerName ?? ''} onChangeText={(v) => up({ partnerName: v })} />
            <Field label="Children" value={f.children ?? ''} onChangeText={(v) => up({ children: v })} />
            <Field label="Work" value={f.career ?? ''} onChangeText={(v) => up({ career: v })} />
            <Field label="Interests" value={f.interests ?? ''} onChangeText={(v) => up({ interests: v })} />
            <Field label="Goals" value={f.goals ?? ''} onChangeText={(v) => up({ goals: v })} />
            <Field label="Notes" value={f.notes ?? ''} onChangeText={(v) => up({ notes: v })} multiline />
          </View>
        </>
      )}
    </Screen>
  );
}
