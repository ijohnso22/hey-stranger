import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';
import { useStore } from '../data/store';

export interface Palette {
  bg: string; surface: string; ink: string; inkSoft: string; inkFaint: string;
  accent: string; onAccent: string; tint: string; line: string; warm: string;
}
export interface Theme extends Palette {
  dark: boolean;
  /** Display face. Direction C uses the system sans for a cooler, minimal feel. */
  serif: string | undefined; serifMedium: string | undefined; serifItalic: string | undefined;
  reduceMotion: boolean;
}

export const DIRECTIONS: Record<'A' | 'B' | 'C', { name: string; blurb: string; light: Palette; dark: Palette }> = {
  A: {
    name: 'Forest', blurb: 'Warm ivory, deep forest green, sage. Editorial.',
    light: { bg: '#F6F2E9', surface: '#FCFAF5', ink: '#1D2923', inkSoft: '#55625A', inkFaint: '#8C958D', accent: '#24493A', onAccent: '#F6F2E9', tint: '#E3E8DA', line: '#E2DCCE', warm: '#A8683E' },
    dark: { bg: '#111713', surface: '#19211C', ink: '#EEEADF', inkSoft: '#A9B3A8', inkFaint: '#76817A', accent: '#AFC8A9', onAccent: '#11201A', tint: '#212E27', line: '#28332C', warm: '#D9A57E' },
  },
  B: {
    name: 'Hello', blurb: 'Cream and the red-orange of the app icon. Warm, a little nostalgic.',
    // accent is the icon's #F93201 deepened slightly so button text stays readable; `brand` moments use the pure red.
    light: { bg: '#FDF7E7', surface: '#FFFCF3', ink: '#2B1A14', inkSoft: '#6E554A', inkFaint: '#A08B7F', accent: '#D9330B', onAccent: '#FFF8E8', tint: '#F8E7CF', line: '#EFE2CB', warm: '#F93201' },
    dark: { bg: '#1A1210', surface: '#241916', ink: '#FBF1E0', inkSoft: '#C7B0A2', inkFaint: '#8E776B', accent: '#FF6A3D', onAccent: '#230D05', tint: '#38211A', line: '#3B2A23', warm: '#F93201' },
  },
  C: {
    name: 'Navy', blurb: 'Deep navy, warm white, muted blue. Minimal.',
    light: { bg: '#F6F4F0', surface: '#FFFFFF', ink: '#0F1B33', inkSoft: '#4F5E78', inkFaint: '#8A95A8', accent: '#15284F', onAccent: '#F6F4F0', tint: '#DEE5F0', line: '#E2E4E9', warm: '#5B7BB5' },
    dark: { bg: '#0A1120', surface: '#121B2E', ink: '#EEF0F5', inkSoft: '#A3AEC2', inkFaint: '#6D7890', accent: '#A4BAE0', onAccent: '#0A1120', tint: '#1B2740', line: '#222E47', warm: '#7F9BD1' },
  },
};

// Web app: the area behind the iOS status bar shows the page background, so keep it in step with the screen.
let themeBg = '';
let overrideBg: string | null = null;
function paintPage() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const c = overrideBg ?? themeBg;
  if (!c) return;
  document.documentElement.style.backgroundColor = c;
  document.body.style.backgroundColor = c;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.setAttribute('content', c); m.removeAttribute('media'); });
}
/** A full-bleed screen (e.g. the red welcome) can claim the page background; pass null to hand it back to the theme. */
export function setPageBackground(color: string | null) { overrideBg = color; paintPage(); }

const Ctx = createContext<Theme>({ ...DIRECTIONS.A.light, dark: false, serif: undefined, serifMedium: undefined, serifItalic: undefined, reduceMotion: false });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const direction = useStore((s) => s.settings.direction);
  const appearance = useStore((s) => s.settings.appearance);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);
  const theme = useMemo<Theme>(() => {
    const dark = appearance === 'system' ? system === 'dark' : appearance === 'dark';
    const sans = direction === 'C';
    return {
      ...DIRECTIONS[direction][dark ? 'dark' : 'light'],
      dark,
      serif: sans ? undefined : 'Newsreader_400Regular',
      serifMedium: sans ? undefined : 'Newsreader_500Medium',
      serifItalic: sans ? undefined : 'Newsreader_400Regular_Italic',
      reduceMotion,
    };
  }, [system, direction, appearance, reduceMotion]);
  useEffect(() => { themeBg = theme.bg; paintPage(); }, [theme.bg]);
  return <Ctx.Provider value={theme}>{children}</Ctx.Provider>;
}
export const useTheme = () => useContext(Ctx);
export const isWeb = Platform.OS === 'web';
