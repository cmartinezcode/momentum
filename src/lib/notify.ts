import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { atTime } from './date';
import type { Task } from './types';

export type PermissionState = NotificationPermission | 'unsupported';

let nativePermissionCache: PermissionState = 'default';

function isNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications');
  } catch {
    return false;
  }
}

export function isNativeApp(): boolean {
  return isNative();
}

function mapNativePermission(display: string): PermissionState {
  if (display === 'granted') return 'granted';
  if (display === 'denied') return 'denied';
  return 'default';
}

export function notificationsSupported(): boolean {
  if (isNative()) return true;
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): PermissionState {
  if (isNative()) return nativePermissionCache;
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

/** Async check (needed on Android, where permissions live in the native plugin). */
export async function checkNotificationPermission(): Promise<PermissionState> {
  if (isNative()) {
    try {
      const result = await LocalNotifications.checkPermissions();
      nativePermissionCache = mapNativePermission(result.display);
      return nativePermissionCache;
    } catch {
      return 'default';
    }
  }
  return notificationPermission();
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (isNative()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display !== 'granted' && current.display !== 'denied') {
        const result = await LocalNotifications.requestPermissions();
        nativePermissionCache = mapNativePermission(result.display);
      } else {
        nativePermissionCache = mapNativePermission(current.display);
      }
      return nativePermissionCache;
    } catch {
      return nativePermissionCache;
    }
  }
  if (!notificationsSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function showSystemNotification(title: string, options: NotificationOptions = {}): Promise<void> {
  if (isNative()) {
    try {
      const permission = await LocalNotifications.checkPermissions();
      if (permission.display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Math.random() * 2_000_000_000) + 1,
            title,
            body: String(options.body ?? ''),
            schedule: { at: new Date(Date.now() + 600) },
            extra: options.data ?? {},
          },
        ],
      });
    } catch {
      // Native notifications can fail if permission was revoked; the toast still informs.
    }
    return;
  }
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const payload: NotificationOptions = {
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-72.png',
    ...options,
  };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, payload);
    } else {
      new Notification(title, payload);
    }
  } catch {
    try {
      new Notification(title, payload);
    } catch {
      // Notifications can still fail in restricted contexts; the in-app toast covers it.
    }
  }
}

function notificationId(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (Math.abs(hash) % 2_147_483_646) + 1;
}

/**
 * Keeps Android's AlarmManager queue in sync with the app's pending task
 * reminders. Only runs inside the Capacitor shell (no-op on the web/PWA).
 */
export async function syncNativeReminders(tasks: Task[]): Promise<void> {
  if (!isNative()) return;
  try {
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== 'granted') return;
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((item) => ({ id: item.id })),
      });
    }
    const now = Date.now();
    const notifications = tasks
      .filter((task) => task.status !== 'done' && task.dueDate && task.dueTime && task.reminderMin != null)
      .map((task) => {
        const due = atTime(task.dueDate as string, task.dueTime as string).getTime();
        const remindAt = due - (task.reminderMin ?? 0) * 60_000;
        return { task, remindAt };
      })
      .filter((item) => item.remindAt > now + 1000)
      .sort((a, b) => a.remindAt - b.remindAt)
      .slice(0, 64)
      .map(({ task, remindAt }) => ({
        id: notificationId(task.id),
        title: 'Momentum · Recordatorio',
        body: task.dueTime ? `${task.dueTime} · ${task.title}` : task.title,
        schedule: { at: new Date(remindAt), allowWhileIdle: true },
        extra: { taskId: task.id, url: '/#/hoy' },
      }));
    if (notifications.length) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch (error) {
    console.warn('No se pudieron programar los recordatorios nativos.', error);
  }
}

/** Opens the linked task when the user taps a native reminder notification. */
export function onNotificationTap(handler: (taskId: string) => void): () => void {
  if (!isNative()) return () => {};
  let handle: { remove: () => Promise<void> } | null = null;
  let cancelled = false;
  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const taskId = event.notification.extra?.taskId;
    if (typeof taskId === 'string') handler(taskId);
  }).then((listener) => {
    if (cancelled) void listener.remove();
    else handle = listener;
  });
  return () => {
    cancelled = true;
    void handle?.remove();
  };
}
