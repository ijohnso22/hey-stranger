/**
 * Contact import uses the system contact picker: the user chooses one person at a time and the app receives only
 * that card. On iOS the picker runs out-of-process and needs no contacts permission; we never read the address book.
 * NOT YET TESTED ON A PHYSICAL DEVICE.
 */
import { Platform } from 'react-native';
import { Person } from '../domain/types';

export const contactsSupported = Platform.OS !== 'web';

export async function pickContact(): Promise<(Partial<Person> & { firstName: string }) | null | 'denied'> {
  if (!contactsSupported) return null;
  const Contacts = await import('expo-contacts/legacy');
  if (Platform.OS === 'android') {
    const perm = await Contacts.requestPermissionsAsync();
    if (!perm.granted) return 'denied';
  }
  const c = await Contacts.presentContactPickerAsync();
  if (!c) return null;
  const b = c.birthday;
  const birthday = b && b.month != null && b.day != null ? `${b.year ? `${b.year}-` : ''}${String(b.month + 1).padStart(2, '0')}-${String(b.day).padStart(2, '0')}` : undefined;
  return {
    firstName: c.firstName || c.name || 'Unnamed',
    lastName: c.lastName || undefined,
    phone: c.phoneNumbers?.[0]?.number || undefined,
    photoUri: c.image?.uri || undefined,
    birthday,
    career: c.jobTitle || undefined,
  };
}
