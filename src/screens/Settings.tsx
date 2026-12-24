import React, { useEffect, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { exportJSON, useStore } from '../data/store';
import { ReminderSchedule, SelectionMode, Tone } from '../domain/types';
import { fmtHHMM, parseHHMM, uid } from '../domain/time';
import { Btn, Chip, Chips, Field, IconBtn, Row, Screen, Section, T, Toggle } from '../ui/kit';
import { DIRECTIONS, useTheme } from '../theme/theme';
import { permissionStatus, requestPermission, sendTest } from '../services/notifications';
import { confirm, notify } from '../services/comms';
import { BRAND } from '../config/brand';
import { useDialog } from '../ui/Dialog';
import { inPreviewFrame } from '../services/platform';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const shift = (hhmm: string, by: number) => { const m = (parseHHMM(hhmm) + by + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export function TimeStepper({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconBtn icon="minus" label={`${label}: 30 minutes earlier`} onPress={() => onChange(shift(value, -30))} color={t.ink} />
      <T style={{ minWidth: 86, textAlign: 'center', fontWeight: '600' }} accessibilityLabel={`${label} ${fmtHHMM(value)}`}>{fmtHHMM(value)}</T>
      <IconBtn icon="plus" label={`${label}: 30 minutes later`} onPress={() => onChange(shift(value, 30))} color={t.ink} />
    </View>
  );
}

export function ScheduleEditor() {
  const sch = useStore((s) => s.settings.schedule);
  const update = useStore((s) => s.updateSettings);
  const up = (p: Partial<ReminderSchedule>) => update({ schedule: { ...sch, ...p } });
  return (
    <View>
      <Chips<ReminderSchedule['kind']> value={sch.kind} onChange={(kind) => up({ kind })}
        options={[{ label: 'Every day', value: 'daily' }, { label: 'Certain days', value: 'days' }, { label: 'Every few days', value: 'everyX' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }, { label: 'Off', value: 'off' }]} />
      {(sch.kind === 'days' || sch.kind === 'weekly') && (
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}>
          {DAYS.map((d, i) => {
            const on = sch.kind === 'weekly' ? sch.days[0] === i : sch.days.includes(i);
            return <Chip key={i} title={d} selected={on} style={{ paddingHorizontal: 0, width: 40, alignItems: 'center' }}
              onPress={() => up({ days: sch.kind === 'weekly' ? [i] : on ? sch.days.filter((x) => x !== i) : [...sch.days, i].sort() })} />;
          })}
        </View>
      )}
      {sch.kind === 'weekly' && <T v="caption" style={{ marginTop: 6 }}>Every {DAY_NAMES[sch.days[0] ?? 0]}</T>}
      {sch.kind === 'everyX' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <IconBtn icon="minus" label="Fewer days" onPress={() => up({ everyX: Math.max(2, sch.everyX - 1) })} />
          <T style={{ fontWeight: '600' }}>Every {sch.everyX} days</T>
          <IconBtn icon="plus" label="More days" onPress={() => up({ everyX: Math.min(30, sch.everyX + 1) })} />
        </View>
      )}
      {sch.kind === 'monthly' && (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <IconBtn icon="minus" label="Earlier day" onPress={() => up({ dayOfMonth: Math.max(1, sch.dayOfMonth - 1) })} />
          <T style={{ fontWeight: '600' }}>Day {sch.dayOfMonth} of the month</T>
          <IconBtn icon="plus" label="Later day" onPress={() => up({ dayOfMonth: Math.min(31, sch.dayOfMonth + 1) })} />
        </View>
      )}
      {sch.kind !== 'off' && (
        <View style={{ marginTop: 14 }}>
          {sch.times.map((time, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginLeft: -10 }}>
              <TimeStepper label="Reminder time" value={time} onChange={(v) => up({ times: sch.times.map((x, j) => (j === i ? v : x)) })} />
              {sch.times.length > 1 && <IconBtn icon="x" label="Remove this time" onPress={() => up({ times: sch.times.filter((_, j) => j !== i) })} />}
            </View>
          ))}
          {sch.times.length < 4 && <Btn small kind="quiet" icon="plus" title="Another time of day" style={{ alignSelf: 'flex-start' }} onPress={() => up({ times: [...sch.times, shift(sch.times[sch.times.length - 1], 240)] })} />}
          <T v="label" style={{ marginTop: 18 }}>Quiet hours</T>
          {([['From', 'quietStart'], ['Until', 'quietEnd']] as const).map(([label, key]) => (
            <View key={key} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T v="caption" style={{ width: 44 }}>{label}</T>
              <TimeStepper label={`Quiet hours ${label.toLowerCase()}`} value={sch[key]} onChange={(v) => up({ [key]: v })} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function Settings() {
  const t = useTheme();
  const s = useStore();
  const st = s.settings;
  const [perm, setPerm] = useState<string>('unsupported');
  const [circle, setCircle] = useState('');
  useEffect(() => { permissionStatus().then(setPerm); }, []);
  const web = Platform.OS === 'web';

  const doExport = async () => {
    const json = exportJSON();
    if (web && !inPreviewFrame) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'hey-stranger-export.json';
      a.click();
    } else if (web) {
      useDialog.getState().show({ title: 'Export', message: 'On the phone this opens the share sheet so you can save or send the file. In the browser preview you can copy it instead.', copy: json });
    } else await Share.share({ message: json, title: 'Hey Stranger export' });
  };
  const toggleLock = async (on: boolean) => {
    if (!on) return s.updateSettings({ appLock: false });
    if (web) return notify('Not available in the web app', 'App lock needs the App Store version. Your phone’s own lock still protects the app.');
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: `Lock ${BRAND.name}` });
    if (r.success) s.updateSettings({ appLock: true });
    else notify('Couldn’t turn on app lock', 'Set up Face ID, Touch ID or a passcode on this device first.');
  };

  return (
    <Screen>
      <T v="display" accessibilityRole="header">Settings</T>
      <Section><Field label="Your first name" value={s.name} onChangeText={(name) => s.set({ name })} autoCapitalize="words" /></Section>

      <Section label="Reminders" style={{ marginTop: 8 }}>
        {perm !== 'granted' && (
          <View style={{ backgroundColor: t.tint, borderRadius: 12, padding: 16, marginBottom: 16, gap: 10 }}>
            <T>{web ? 'Reminder notifications aren’t available in the web app yet. Everything else works — open the app when you have a moment, or use “I’ve got…”.' : perm === 'denied' ? 'Notifications are turned off for this app. Turn them on in your phone’s Settings to get reminders.' : 'Allow notifications so a gentle nudge can reach you. Nothing else is ever sent.'}</T>
            {perm === 'undetermined' && <Btn small title="Allow notifications" onPress={async () => { await requestPermission(); setPerm(await permissionStatus()); }} style={{ alignSelf: 'flex-start' }} />}
          </View>
        )}
        <ScheduleEditor />
        {perm === 'granted' && <Btn small kind="secondary" title="Send a test in 5 seconds" style={{ alignSelf: 'flex-start', marginTop: 14 }} onPress={() => sendTest(s)} />}
      </Section>

      <Section label="Who gets suggested">
        <Chips<SelectionMode> value={st.mode} onChange={(mode) => s.updateSettings({ mode, modeCircleId: mode === 'circle' ? st.modeCircleId ?? s.circles[0]?.id : st.modeCircleId })}
          options={[{ label: 'Smart', value: 'smart' }, { label: 'Truly random', value: 'random' }, { label: 'Longest since', value: 'longest' }, { label: 'One circle', value: 'circle' }, { label: 'Life events first', value: 'followup' }]} />
        <T v="caption" style={{ marginTop: 8 }}>
          {{ smart: 'Random, but leaning toward whoever is most overdue for how often you want to talk to them.', random: 'Everyone who is due has an equal chance.', longest: 'Always the person it has been longest with.', circle: 'Only people from the circle you choose.', followup: 'Someone with something happening this week comes first.' }[st.mode]}
        </T>
        {st.mode === 'circle' && <View style={{ marginTop: 12 }}><Chips options={s.circles.map((c) => ({ label: c.name, value: c.id }))} value={st.modeCircleId} onChange={(modeCircleId) => s.updateSettings({ modeCircleId })} /></View>}
      </Section>

      <Section label="Notification tone">
        <Chips<Tone> value={st.tone} onChange={(tone) => s.updateSettings({ tone })} options={(['warm', 'casual', 'minimal', 'direct', 'playful'] as Tone[]).map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v }))} />
      </Section>

      <Section label="Privacy">
        <Row title="Hide details on the lock screen" sub="Reminders won’t show names or notes" right={<Toggle label="Hide details on the lock screen" value={st.hideDetailsOnLockScreen} onChange={(v) => s.updateSettings({ hideDetailsOnLockScreen: v })} />} />
        <Row title="App lock" sub="Face ID, Touch ID or passcode to open" right={<Toggle label="App lock" value={st.appLock} onChange={toggleLock} />} />
        <T v="caption" style={{ marginTop: 12 }}>
          Everything lives on this device. No account, no ads, no trackers, nothing uploaded. {BRAND.name} can’t see your call log or messages — Apple and Google don’t allow it — so it only knows what you tell it. It never contacts anyone; it opens your phone app and you place the call.
        </T>
      </Section>

      <Section label="Note helper">
        <T v="caption">“Pull out things to remember” runs on this device with simple rules. Your notes are never sent anywhere. Cloud AI summaries aren’t built yet; when they are, they’ll be off until you turn them on here.</T>
      </Section>

      <Section label="Look">
        {(Object.keys(DIRECTIONS) as ('A' | 'B' | 'C')[]).map((k) => {
          const d = DIRECTIONS[k], pal = d[t.dark ? 'dark' : 'light'];
          return <Row key={k} title={d.name} sub={d.blurb} onPress={() => s.updateSettings({ direction: k })}
            left={<View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: pal.bg, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: pal.accent }} /></View>}
            right={st.direction === k ? <T v="caption" color={t.accent} style={{ fontWeight: '600' }}>Selected</T> : <View />} />;
        })}
        <View style={{ marginTop: 14 }}><Chips value={st.appearance} onChange={(appearance) => s.updateSettings({ appearance })} options={[{ label: 'Match phone', value: 'system' as const }, { label: 'Light', value: 'light' as const }, { label: 'Dark', value: 'dark' as const }]} /></View>
      </Section>

      <Section label="Circles">
        {s.circles.map((c) => {
          const n = s.people.filter((p) => p.circleId === c.id).length;
          return <Row key={c.id} title={c.name} sub={n ? `${n} ${n === 1 ? 'person' : 'people'}` : undefined}
            right={<IconBtn icon="x" label={`Remove circle ${c.name}`} onPress={() => confirm(`Remove “${c.name}”?`, n ? 'People in it stay; they just won’t have a circle.' : 'You can add it back any time.', 'Remove', () => s.set({ circles: s.circles.filter((x) => x.id !== c.id) }))} />} />;
        })}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="" accessibilityLabel="New circle name" placeholder="New circle" value={circle} onChangeText={setCircle} /></View>
          <Btn small kind="secondary" title="Add" disabled={!circle.trim()} style={{ minHeight: 48 }} onPress={() => { s.set({ circles: [...s.circles, { id: uid(), name: circle.trim() }] }); setCircle(''); }} />
        </View>
      </Section>

      <Section label="Your data" style={{ marginTop: 8 }}>
        <Row title="Export everything" sub="A readable file of all people and history" onPress={doExport} />
        {s.people.some((p) => p.isSample)
          ? <Row title="Remove sample people" sub="Clears the fictional demo data, keeps yours" onPress={() => confirm('Remove sample people?', 'The fictional demo contacts and their history will be removed.', 'Remove', s.removeSample)} />
          : <Row title="Load sample people" sub="Nine fictional contacts to explore with" onPress={s.loadSample} />}
        <Row danger title="Delete everything" sub="Erase all people, history and settings from this device" onPress={() => confirm('Delete everything?', 'Every person, conversation and setting will be permanently erased from this device. This can’t be undone.', 'Delete everything', s.deleteEverything)} />
      </Section>
      <T v="caption" color={t.inkFaint} style={{ marginTop: 30, textAlign: 'center' }}>{BRAND.name} · {BRAND.slogan}</T>
    </Screen>
  );
}
