import { apiFetch } from '@/lib/api';
import type { Notification } from '@/lib/types';

export type AdminNotice = {
  token: string;
  notifications: Notification[];
};

let shown = false;
let pending: AdminNotice | null = null;
let listener: ((notice: AdminNotice | null) => void) | null = null;

/** Lets <AdminNoticeModal /> receive the notice; it also gets one fetched before it mounted. */
export function subscribeAdminNotice(fn: (notice: AdminNotice | null) => void) {
  listener = fn;
  fn(pending);
  return () => {
    if (listener === fn) listener = null;
  };
}

function setPending(notice: AdminNotice | null) {
  pending = notice;
  listener?.(notice);
}

export async function showNotificationsOnce(token: string | null) {
  if (shown || !token) return;

  try {
    const notifications = await apiFetch<Notification[]>('/notifications', { token });
    if (!notifications.length) return;

    shown = true;
    setPending({ token, notifications });
  } catch {
    // No notifications or offline – ignore silently
  }
}

/** Closes the notice and marks every shown notification as read. */
export function acknowledgeAdminNotice() {
  const notice = pending;
  setPending(null);
  if (!notice) return;
  notice.notifications.forEach((n) => {
    apiFetch(`/notifications/${n.id}/read`, {
      token: notice.token,
      method: 'PATCH',
      body: {},
    }).catch(() => {});
  });
}
