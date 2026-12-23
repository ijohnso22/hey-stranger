/**
 * Local notifications. Reminders are pre-scheduled on the device (no server, works offline). iOS allows 64 pending
 * notifications per app, so we keep a rolling window and top it up every time the app opens or data changes.
 * NOT YET TESTED ON A PHYSICAL DEVICE — see PROJECT_STATUS.md.
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { ctxFrom, State } from '../data/store';
import { pick } from '../domain/recommend';
import { nextFireDates } from '../domain/schedule';
import { notificationCopy } from '../domain/notifCopy';

export const CATEGORY = 'reach';
const WINDOW = 20;
const native = Platform.OS !== 'web';

export async function initNotifications() {
  if (!native) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', { name: 'Reconnect reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'call', buttonTitle: 'Call now', options: { opensAppToForeground: true } },
    { identifier: 'text', buttonTitle: 'Text', options: { opensAppToForeground: true } },
    { identifier: 'snooze', buttonTitle: 'Snooze', options: { opensAppToForeground: false } },
    { identifier: 'else', buttonTitle: 'Someone else', options: { opensAppToForeground: true } },
    { identifier: 'done', buttonTitle: 'Mark as contacted', options: { opensAppToForeground: true } },
  ]);
}

export async function permissionStatus(): Promise<'granted' | 'denied' | 'undetermined' | 'unsupported'> {
  if (!native) return 'unsupported';
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}
export async function requestPermission(): Promise<boolean> {
  if (!native) return false;
  const p = await Notifications.requestPermissionsAsync();
  return p.granted;
}

/** Cancel and re-plan the upcoming reminders from current data. Safe to call often. */
export async function syncNotifications(s: State): Promise<number> {
  if (!native) return 0;
  try {
    if ((await permissionStatus()) !== 'granted') return 0;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const dates = nextFireDates(s.settings.schedule, new Date(), WINDOW);
    const used: string[] = [];
    let count = 0;
    for (const date of dates) {
      // Evaluate as of the fire time so "it's been N days" is true when it lands.
      const ctx = { ...ctxFrom(s, date), recentPickIds: [...used].reverse() };
      const r = pick(ctx, { mode: s.settings.mode, circleId: s.settings.modeCircleId, excludeIds: used.slice(-3) });
      const copy = r.state
        ? notificationCopy(r.state, s.settings.tone, s.settings.hideDetailsOnLockScreen, date)
        : { title: 'Have a few minutes?', body: 'Someone might love hearing from you.' };
      if (r.state) used.push(r.state.person.id);
      await Notifications.scheduleNotificationAsync({
        content: { title: copy.title, body: copy.body, categoryIdentifier: r.state ? CATEGORY : undefined, data: { personId: r.state?.person.id ?? null } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'reminders' },
      });
      count++;
    }
    return count;
  } catch (e) {
    console.warn('notification sync failed', e);
    return 0;
  }
}

export async function sendTest(s: State) {
  if (!native) return false;
  const r = pick(ctxFrom(s), { mode: s.settings.mode, circleId: s.settings.modeCircleId, allowEarly: true });
  const copy = r.state ? notificationCopy(r.state, s.settings.tone, s.settings.hideDetailsOnLockScreen, new Date()) : { title: 'Have a few minutes?', body: 'Someone might love hearing from you.' };
  await Notifications.scheduleNotificationAsync({
    content: { ...copy, categoryIdentifier: r.state ? CATEGORY : undefined, data: { personId: r.state?.person.id ?? null } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: 'reminders' },
  });
  return true;
}

export function onResponse(handler: (action: string, personId: string | null) => void) {
  if (!native) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const personId = (r.notification.request.content.data as { personId?: string | null })?.personId ?? null;
    handler(r.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ? 'open' : r.actionIdentifier, personId);
  });
  return () => sub.remove();
}
