import React, { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStore } from '../data/store';
import { Avatar, Btn, Chips, Field, LAST_METHODS, Row, Screen, T } from '../ui/kit';
import { LastMethod } from '../domain/types';
import { setPageBackground, useTheme } from '../theme/theme';
import { ScheduleEditor } from './Settings';
import { CADENCES } from './EditPerson';
import { contactsSupported, pickContact } from '../services/contacts';
import { permissionStatus, requestPermission } from '../services/notifications';
import { notify } from '../services/comms';
import { addDays } from '../domain/time';
import { BRAND, BRAND_CREAM, BRAND_RED } from '../config/brand';

export default function Onboarding() {
  const t = useTheme();
  const s = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [first, setFirst] = useState('');
  const [cadence, setCadence] = useState(30);
  const [last, setLast] = useState<number | undefined>();
  const [how, setHow] = useState<LastMethod | undefined>();
  const mine = s.people.filter((p) => !p.isSample);
  const next = () => setStep(step + 1);
  // On the red welcome screen, paint the area behind the status bar red too.
  useEffect(() => { setPageBackground(step === 0 ? BRAND_RED : null); return () => setPageBackground(null); }, [step]);
  const finish = (sample: boolean) => { if (sample) s.loadSample(); s.set({ onboarded: true }); };
  const add = (p: { firstName: string; lastName?: string; phone?: string; photoUri?: string; birthday?: string }) => {
    s.addPerson({ ...p, cadenceDays: cadence, lastContactAt: last !== undefined && last >= 0 ? addDays(new Date(), -last).toISOString() : undefined, lastContactApprox: last !== undefined && last >= 0, lastContactMethod: last !== undefined && last >= 0 ? how : undefined });
    setFirst(''); setLast(undefined); setHow(undefined);
  };
  const addTyped = () => { const [fn, ...rest] = first.trim().split(/\s+/); add({ firstName: fn, lastName: rest.join(' ') || undefined }); };
  const fromContacts = async () => {
    const c = await pickContact();
    if (c === 'denied') return notify('Contacts are off', 'No problem — type a name instead.');
    if (c) add(c);
  };
  const skip = <Btn kind="quiet" title="Skip for now" onPress={next} />;

  if (step === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: BRAND_RED, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24, paddingHorizontal: 28 }}>
        <StatusBar style="light" />
        <View style={{ flex: 1, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
          <Image source={require('../../assets/icon.png')} accessibilityLabel={`${BRAND.name} logo`} style={{ width: 92, height: 92, marginLeft: -8 }} />
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <T v="display" color={BRAND_CREAM} style={{ fontSize: 44, lineHeight: 48 }} accessibilityRole="header">When was the last time you called someone just to see how they were doing?</T>
            <T color={BRAND_CREAM} style={{ marginTop: 20, fontSize: 18, lineHeight: 27, opacity: 0.92 }}>Life gets busy. The people who matter shouldn’t get lost in it.</T>
          </View>
          <Btn title="Let’s begin" onPress={next} style={{ backgroundColor: BRAND_CREAM }} kind="secondary" />
        </View>
      </View>
    );
  }
  if (step === 1) {
    return (
      <Screen footer={<><Btn title="Continue" onPress={next} />{skip}</>}>
        <T v="label">1 of 4</T>
        <T v="display" style={{ marginTop: 8, marginBottom: 24 }} accessibilityRole="header">What should we call you?</T>
        <Field label="First name" value={s.name} onChangeText={(name) => s.set({ name })} autoFocus autoCapitalize="words" returnKeyType="next" onSubmitEditing={next} />
        <T v="caption">No account, no email. Everything you add stays on this phone.</T>
      </Screen>
    );
  }
  if (step === 2) {
    return (
      <Screen footer={<><Btn title={first.trim() ? `Add ${first.trim().split(' ')[0]} and continue` : mine.length ? 'Continue' : 'Continue without adding'} onPress={() => { if (first.trim()) addTyped(); next(); }} /></>}>
        <T v="label">2 of 4</T>
        <T v="display" style={{ marginTop: 8 }} accessibilityRole="header">Who don’t you want to lose touch with?</T>
        <T color={t.inkSoft} style={{ marginTop: 10, marginBottom: 22 }}>Start with two or three. You choose each person — {BRAND.name} never reads your whole address book.</T>
        {mine.map((p) => <Row key={p.id} left={<Avatar person={p} size={38} />} title={`${p.firstName} ${p.lastName ?? ''}`} right={<Btn small kind="quiet" title="Remove" onPress={() => s.deletePerson(p.id)} />} />)}
        <View style={{ marginTop: mine.length ? 22 : 0 }}>
          <Field label="Name" value={first} onChangeText={setFirst} autoCapitalize="words" placeholder="e.g. Jake Miller" />
          {!!first.trim() && (
            <>
              <T v="label" style={{ marginBottom: 8 }}>How often would you like to talk?</T>
              <Chips options={CADENCES} value={cadence} onChange={setCadence} />
              <T v="label" style={{ marginBottom: 8, marginTop: 18 }}>When did you last really talk?</T>
              <Chips options={[{ label: 'This week', value: 3 }, { label: '~1 month', value: 30 }, { label: '~3 months', value: 90 }, { label: '~6 months', value: 180 }, { label: 'A year+', value: 400 }, { label: 'Not sure', value: -1 }]} value={last} onChange={setLast} />
              {last !== undefined && last >= 0 && (
                <>
                  <T v="label" style={{ marginBottom: 8, marginTop: 18 }}>How was that?</T>
                  <Chips options={LAST_METHODS} value={how} onChange={(v) => setHow(v === how ? undefined : v)} />
                </>
              )}
              <Btn kind="secondary" title={`Add ${first.trim().split(' ')[0]}`} style={{ marginTop: 18 }} onPress={addTyped} />
            </>
          )}
          {!first.trim() && contactsSupported && <Btn kind="secondary" icon="book" title="Choose from my contacts" onPress={fromContacts} />}
        </View>
      </Screen>
    );
  }
  if (step === 3) {
    return (
      <Screen footer={<><Btn title="Continue" onPress={async () => { if ((await permissionStatus()) === 'undetermined') await requestPermission(); next(); }} />{skip}</>}>
        <T v="label">3 of 4</T>
        <T v="display" style={{ marginTop: 8 }} accessibilityRole="header">When’s a good moment for a nudge?</T>
        <T color={t.inkSoft} style={{ marginTop: 10, marginBottom: 22 }}>One person at a time, at a time that suits you. On the next tap your phone will ask to allow notifications — that’s all they’re used for.</T>
        <ScheduleEditor />
      </Screen>
    );
  }
  return (
    <Screen footer={<>{mine.length === 0 ? <><Btn title="Explore with sample people" onPress={() => finish(true)} /><Btn kind="quiet" title="Start empty" onPress={() => finish(false)} /></> : <><Btn title="Open Hey Stranger" onPress={() => finish(false)} /><Btn kind="quiet" title="Also add sample people to explore" onPress={() => finish(true)} /></>}</>}>
      <T v="label">4 of 4</T>
      <T v="display" style={{ marginTop: 8 }} accessibilityRole="header">One more thing: “I’ve got time.”</T>
      <T color={t.inkSoft} style={{ marginTop: 14 }}>Ten minutes in a waiting room. Twenty on a walk. Two hours on the highway.</T>
      <T color={t.inkSoft} style={{ marginTop: 12 }}>Tell {BRAND.name} how long you have and it will suggest who fits — and for longer stretches, line up a few people in a row.</T>
      <T color={t.inkSoft} style={{ marginTop: 12 }}>It gets better as you log how long your calls actually run. And it will never cut a good conversation short.</T>
    </Screen>
  );
}
