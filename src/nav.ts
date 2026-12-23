import { createNavigationContainerRef } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Person } from './domain/types';

export type Routes = {
  Tabs: undefined;
  GotTime: { minutes?: number; roadTrip?: boolean } | undefined;
  Person: { id: string };
  EditPerson: { id?: string; prefill?: Partial<Person> } | undefined;
  Log: { personId: string; via?: 'call' | 'text'; startedAt?: number; interactionId?: string; preset?: 'talked' };
};
export type ScreenProps<K extends keyof Routes> = NativeStackScreenProps<Routes, K>;
export const navRef = createNavigationContainerRef<Routes>();
