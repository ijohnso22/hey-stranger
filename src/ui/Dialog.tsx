/** In-app dialog used on web, where the browser's alert/confirm may be unavailable. Native uses system alerts. */
import React from 'react';
import { Pressable, View } from 'react-native';
import { create } from 'zustand';
import { useTheme } from '../theme/theme';
import { Btn, T } from './kit';

interface DialogState { open: null | { title: string; message?: string; action?: string; onYes?: () => void; copy?: string } ; show: (d: DialogState['open']) => void }
export const useDialog = create<DialogState>((set) => ({ open: null, show: (open) => set({ open }) }));

export function DialogHost() {
  const t = useTheme();
  const { open, show } = useDialog();
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => setCopied(false), [open]);
  if (!open) return null;
  const close = () => show(null);
  return (
    <Pressable accessibilityLabel="Dismiss" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 28, zIndex: 100 }}>
      <Pressable accessibilityRole="alert" onPress={() => {}} style={{ backgroundColor: t.surface, borderRadius: 16, padding: 22, gap: 10, maxWidth: 380, width: '100%', alignSelf: 'center' }}>
        <T v="heading">{open.title}</T>
        {!!open.message && <T color={t.inkSoft}>{open.message}</T>}
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          {open.copy !== undefined && <Btn small kind="secondary" title={copied ? 'Copied' : 'Copy to clipboard'} onPress={() => { navigator.clipboard?.writeText(open.copy!).then(() => setCopied(true)).catch(() => {}); }} />}
          {open.onYes ? <><Btn small kind="quiet" title="Cancel" onPress={close} /><Btn small title={open.action ?? 'OK'} onPress={() => { close(); open.onYes!(); }} /></> : <Btn small title="OK" onPress={close} />}
        </View>
      </Pressable>
    </Pressable>
  );
}
