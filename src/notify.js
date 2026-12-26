import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/** Real phone notifications. In a normal browser these functions do nothing. */
export const onPhone = Capacitor.isNativePlatform();

export async function start(onAnswer) {
  if (!onPhone) return;
  await LocalNotifications.createChannel({ id: 'nudges', name: 'Reminders', importance: 4 });
  await LocalNotifications.registerActionTypes({ types: [{ id: 'nudge', actions: [{ id: 'done', title: 'Done', foreground: true }, { id: 'later', title: 'Not now', foreground: true }] }] });
  await LocalNotifications.addListener('localNotificationActionPerformed', ({ actionId, notification }) => {
    if (actionId === 'done' || actionId === 'later') onAnswer(notification.id, actionId);
  });
}
export async function allowed(ask = false) {
  if (!onPhone) return true;
  const { display } = ask ? await LocalNotifications.requestPermissions() : await LocalNotifications.checkPermissions();
  return display === 'granted';
}
let queue = Promise.resolve();
/** Replace everything that is waiting. Calls run one after another. */
export function sync(events, habits) {
  if (!onPhone) return queue;
  queue = queue.catch(() => {}).then(async () => {
    if (!(await allowed())) return;
    const { notifications } = await LocalNotifications.getPending();
    if (notifications.length) await LocalNotifications.cancel({ notifications: notifications.map(({ id }) => ({ id })) });
    const list = events.filter((e) => e.at > Date.now()).map((e) => ({
      id: e.id, title: habits.find((h) => h.id === e.habit).name, body: 'Tap Done when you finish.', channelId: 'nudges', actionTypeId: 'nudge',
      schedule: { at: new Date(e.at), allowWhileIdle: true },
    }));
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  });
  return queue;
}
