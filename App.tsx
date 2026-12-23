import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useFonts, Newsreader_400Regular, Newsreader_400Regular_Italic, Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import { Feather } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useStore } from './src/data/store';
import { ThemeProvider, useTheme } from './src/theme/theme';
import { navRef, Routes } from './src/nav';
import { initNotifications, onResponse, syncNotifications } from './src/services/notifications';
import { reach } from './src/services/comms';
import { Btn, T } from './src/ui/kit';
import { BRAND } from './src/config/brand';
import { DialogHost } from './src/ui/Dialog';
import Home from './src/screens/Home';
import People from './src/screens/People';
import Insights from './src/screens/Insights';
import Settings from './src/screens/Settings';
import GotTime from './src/screens/GotTime';
import PersonDetail from './src/screens/PersonDetail';
import EditPerson from './src/screens/EditPerson';
import Log from './src/screens/Log';
import Onboarding from './src/screens/Onboarding';

const Stack = createNativeStackNavigator<Routes>();
const Tab = createBottomTabNavigator();
const ICONS = { Today: 'sun', People: 'users', Lately: 'circle', Settings: 'sliders' } as const;

function Tabs() {
  const t = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.inkFaint,
        tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line, ...(Platform.OS === 'web' ? { height: 62, paddingBottom: 8 } : {}) },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color }) => <Feather name={ICONS[route.name as keyof typeof ICONS]} size={21} color={color} />,
      })}
    >
      <Tab.Screen name="Today" component={Home} />
      <Tab.Screen name="People" component={People} />
      <Tab.Screen name="Lately" component={Insights} />
      <Tab.Screen name="Settings" component={Settings} />
    </Tab.Navigator>
  );
}

function whenReady(fn: () => void) {
  if (navRef.isReady()) fn();
  else setTimeout(() => navRef.isReady() && fn(), 600);
}

function Root() {
  const t = useTheme();
  const hydrated = useStore((s) => s.hydrated);
  const onboarded = useStore((s) => s.onboarded);
  const appLock = useStore((s) => s.settings.appLock);
  const [unlocked, setUnlocked] = useState(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const unlock = async () => {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: `Unlock ${BRAND.name}` });
    if (r.success) setUnlocked(true);
  };
  useEffect(() => { if (hydrated && appLock && !unlocked && Platform.OS !== 'web') unlock(); }, [hydrated, appLock]);
  useEffect(() => {
    if (!appLock) return;
    const sub = AppState.addEventListener('change', (st) => { if (st === 'background') setUnlocked(false); else if (st === 'active') setUnlocked((u) => { if (!u) unlock(); return u; }); });
    return () => sub.remove();
  }, [appLock]);

  // Notifications: set up once, re-plan (debounced) whenever the data that drives them changes or the app returns.
  useEffect(() => {
    initNotifications().catch(() => {});
    const plan = () => { if (syncTimer.current) clearTimeout(syncTimer.current); syncTimer.current = setTimeout(() => syncNotifications(useStore.getState()), 1500); };
    const unsub = useStore.subscribe((a, b) => { if (a.people !== b.people || a.interactions !== b.interactions || a.events !== b.events || a.settings !== b.settings || a.onboarded !== b.onboarded) plan(); });
    const app = AppState.addEventListener('change', (st) => st === 'active' && plan());
    plan();
    const off = onResponse((action, personId) => {
      const s = useStore.getState();
      const person = s.people.find((p) => p.id === personId);
      if (!person) return;
      if (action === 'snooze') return s.snooze(person.id, 1);
      if (action === 'else') { s.snooze(person.id, 1); s.feature(null); return; }
      s.feature(person.id);
      if (action === 'done') return whenReady(() => navRef.navigate('Log', { personId: person.id, preset: 'talked' }));
      if (action === 'call' || action === 'text') {
        const startedAt = Date.now();
        reach(person, action).then((ok) => ok && whenReady(() => navRef.navigate('Log', { personId: person.id, via: action, startedAt })));
      }
    });
    return () => { unsub(); app.remove(); off(); };
  }, []);

  if (!hydrated) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (appLock && !unlocked && Platform.OS !== 'web') {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 }}>
        <T v="title">{BRAND.name} is locked</T>
        <Btn title="Unlock" onPress={unlock} />
      </View>
    );
  }
  if (!onboarded) return <Onboarding />;

  const base = t.dark ? DarkTheme : DefaultTheme;
  return (
    <NavigationContainer ref={navRef} theme={{ ...base, colors: { ...base.colors, background: t.bg, card: t.bg, text: t.ink, border: t.line, primary: t.accent } }} documentTitle={{ formatter: () => BRAND.name }}>
      <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: t.reduceMotion ? 'fade' : 'default' }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Person" component={PersonDetail} />
        <Stack.Screen name="GotTime" component={GotTime} options={{ presentation: 'modal' }} />
        <Stack.Screen name="EditPerson" component={EditPerson} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Log" component={Log} options={{ presentation: 'modal' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ Newsreader_400Regular, Newsreader_400Regular_Italic, Newsreader_500Medium, ...Feather.font });
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemedStatusBar />
        <Frame><Root /><DialogHost /></Frame>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
function ThemedStatusBar() {
  const t = useTheme();
  return <StatusBar style={t.dark ? 'light' : 'dark'} />;
}

/** In a desktop browser, show the app at phone width so the preview reads like the real thing. */
function Frame({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: t.dark ? '#000' : t.line, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, backgroundColor: t.bg, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}
