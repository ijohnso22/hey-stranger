import { Alert, Linking, Platform } from 'react-native';
import { Person } from '../domain/types';
import { useDialog } from '../ui/Dialog';
import { inPreviewFrame } from './platform';

/** Opens the phone/messages app. Nothing is ever sent or dialled without the user tapping in the system UI. */
export async function reach(person: Person, via: 'call' | 'text'): Promise<boolean> {
  if (!person.phone) {
    notify('No phone number yet', `Add a number for ${person.firstName} to call or text from here.`);
    return false;
  }
  // An embedded preview can't hand off to the phone app; let the flow continue so logging can be reviewed.
  if (inPreviewFrame) return true;
  const number = person.phone.replace(/[^\d+]/g, '');
  const url = via === 'call' ? `tel:${number}` : `sms:${number}`;
  try {
    // Installed web app: navigate to the tel:/sms: link so iOS hands off to Phone or Messages.
    if (Platform.OS === 'web') { window.location.href = url; return true; }
    await Linking.openURL(url);
    return true;
  } catch {
    notify("Couldn't open that", via === 'call' ? 'This device can’t place calls.' : 'This device can’t send messages.');
    return false;
  }
}

export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') useDialog.getState().show({ title, message });
  else Alert.alert(title, message);
}

export function confirm(title: string, message: string, action: string, onYes: () => void, destructive = true) {
  if (Platform.OS === 'web') {
    useDialog.getState().show({ title, message, action, onYes });
    return;
  }
  Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: destructive ? 'destructive' : 'default', onPress: onYes }]);
}
