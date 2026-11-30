import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { HungerAlert, Pet, Project } from '@/lib/types';

// Local "your pet is hungry" reminders, one per hunger level (60, 30, 10). The
// backend owns the decay and sends `hungerAlerts` (when hunger crosses each level);
// the app only schedules them. Any change of those dates (feeding, a commit) cancels
// the pet's reminders and schedules the new ones.

const PREFIX = 'hunger-pet-';
/** Last alerts scheduled per pet, to skip identical reschedules on every render. */
const scheduledKey = new Map<number, string>();
/** Serializes the work per pet: the list and the detail screen may sync it at once. */
const queue = new Map<number, Promise<void>>();

const petPrefix = (petId: number) => `${PREFIX}${petId}-`;
const identifierFor = (petId: number, level: number) => `${petPrefix(petId)}${level}`;

/** Pet id of a hunger reminder identifier (`hunger-pet-12-30`, or the old `hunger-pet-12`). */
function petIdOf(identifier: string) {
  return Number(identifier.slice(PREFIX.length).split('-')[0]);
}

function messageFor(level: number, repoName: string, petName: string) {
  if (level >= 50) {
    return {
      title: `Tu mascota de ${repoName} tiene hambre`,
      body: `${petName} empieza a tener hambre. ¡Dale un commit!`,
    };
  }
  if (level >= 20) {
    return {
      title: `Tu mascota de ${repoName} tiene mucha hambre`,
      body: `${petName} necesita comer ya. ¡Dale un commit!`,
    };
  }
  return {
    title: `¡Tu mascota de ${repoName} se muere de hambre!`,
    body: `${petName} está a punto de quedarse sin energía. ¡Aliméntala!`,
  };
}

/** Alerts sent by the backend; older backends only send `hungryAt` (level 30). */
function alertsOf(pet: Pet): HungerAlert[] {
  if (pet.hungerAlerts?.length) return pet.hungerAlerts;
  return pet.hungryAt ? [{ level: 30, at: pet.hungryAt }] : [];
}

async function canNotify() {
  if (Platform.OS === 'web') return false;
  // Never prompts: the permission is requested by usePushNotifications.
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

function enqueue(petId: number, task: () => Promise<void>) {
  const next = (queue.get(petId) ?? Promise.resolve()).then(task, task);
  queue.set(petId, next);
  return next.finally(() => {
    if (queue.get(petId) === next) queue.delete(petId);
  });
}

async function cancelScheduledFor(petId: number) {
  scheduledKey.delete(petId);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(PREFIX) && petIdOf(n.identifier) === petId)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {}))
  );
}

export function cancelHungerReminder(petId: number) {
  if (Platform.OS === 'web') return Promise.resolve();
  return enqueue(petId, () => cancelScheduledFor(petId));
}

/** Schedules (or replaces) the reminders of one pet. Levels already crossed are skipped. */
export function scheduleHungerReminder(pet: Pet, repoName: string) {
  if (Platform.OS === 'web') return Promise.resolve();
  return enqueue(pet.id, async () => {
    if (!(await canNotify())) return;

    const now = Date.now();
    const upcoming = alertsOf(pet)
      .map((a) => ({ level: a.level, date: new Date(a.at) }))
      .filter((a) => !Number.isNaN(a.date.getTime()) && a.date.getTime() > now);

    const key = `${repoName}|${pet.name}|${upcoming.map((a) => `${a.level}@${a.date.getTime()}`).join(',')}`;
    if (scheduledKey.get(pet.id) === key) return;

    await cancelScheduledFor(pet.id);
    for (const { level, date } of upcoming) {
      await Notifications.scheduleNotificationAsync({
        identifier: identifierFor(pet.id, level),
        content: {
          ...messageFor(level, repoName, pet.name),
          data: {
            type: 'hunger',
            level,
            projectId: String(pet.projectId),
            petId: String(pet.id),
          },
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: 'default',
        },
      });
    }
    scheduledKey.set(pet.id, key);
  });
}

/** Syncs every visible pet and cancels reminders of pets no longer listed (hidden, deleted). */
export async function syncHungerReminders(projects: Project[]) {
  if (Platform.OS === 'web') return;
  const visible = projects.filter((p): p is Project & { pet: Pet } => Boolean(p.pet));
  const keep = new Set(visible.map((p) => p.pet.id));

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const stale = new Set(
    scheduled
      .filter((n) => n.identifier.startsWith(PREFIX))
      .map((n) => petIdOf(n.identifier))
      .filter((id) => !keep.has(id))
  );
  await Promise.all([...stale].map((id) => cancelHungerReminder(id)));
  await Promise.all(visible.map((p) => scheduleHungerReminder(p.pet, p.name)));
}

/** On sign-out: the reminders belong to the user who is leaving. */
export async function cancelAllHungerReminders() {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const petIds = new Set(
    scheduled.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => petIdOf(n.identifier))
  );
  await Promise.all([...petIds].map((id) => cancelHungerReminder(id)));
}
