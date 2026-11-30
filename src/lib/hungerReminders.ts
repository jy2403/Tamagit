import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Pet, Project } from '@/lib/types';

// Local "your pet is hungry" reminders. The backend owns the decay and sends
// `hungryAt` (when hunger reaches its threshold); the app only schedules it.
// Scheduling again with the same identifier replaces the previous reminder, so
// feeding (which moves hungryAt) reschedules it.

const PREFIX = 'hunger-pet-';
const scheduledAt = new Map<number, string>();

const identifierFor = (petId: number) => `${PREFIX}${petId}`;

async function canNotify() {
  if (Platform.OS === 'web') return false;
  // Never prompts: the permission is requested by usePushNotifications.
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

export async function cancelHungerReminder(petId: number) {
  if (Platform.OS === 'web') return;
  scheduledAt.delete(petId);
  await Notifications.cancelScheduledNotificationAsync(identifierFor(petId)).catch(() => {});
}

/** Schedules (or replaces) the reminder for one pet. A pet that is already hungry gets none. */
export async function scheduleHungerReminder(pet: Pet, repoName: string) {
  if (!pet.hungryAt || !(await canNotify())) return;

  const date = new Date(pet.hungryAt);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    await cancelHungerReminder(pet.id);
    return;
  }
  if (scheduledAt.get(pet.id) === pet.hungryAt) return;

  await Notifications.scheduleNotificationAsync({
    identifier: identifierFor(pet.id),
    content: {
      title: `Tu mascota de ${repoName} tiene hambre`,
      body: `${pet.name} necesita comer. ¡Dale un commit!`,
      data: { type: 'hunger', projectId: String(pet.projectId), petId: String(pet.id) },
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      channelId: 'default',
    },
  });
  scheduledAt.set(pet.id, pet.hungryAt);
}

/** Syncs every visible pet and cancels reminders of pets no longer listed (hidden, deleted). */
export async function syncHungerReminders(projects: Project[]) {
  if (Platform.OS === 'web') return;
  const visible = projects.filter((p): p is Project & { pet: Pet } => Boolean(p.pet));
  const keep = new Set(visible.map((p) => identifierFor(p.pet.id)));

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(PREFIX) && !keep.has(n.identifier))
      .map((n) => cancelHungerReminder(Number(n.identifier.slice(PREFIX.length))))
  );
  await Promise.all(visible.map((p) => scheduleHungerReminder(p.pet, p.name)));
}

/** On sign-out: the reminders belong to the user who is leaving. */
export async function cancelAllHungerReminders() {
  if (Platform.OS === 'web') return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.identifier.startsWith(PREFIX))
      .map((n) => cancelHungerReminder(Number(n.identifier.slice(PREFIX.length))))
  );
}
