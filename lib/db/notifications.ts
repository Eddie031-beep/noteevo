import { getDb } from './driver'
import { bool, json, newId, now } from './rows'
import type { Notification } from '@/types'

/** Evento global para que la campana recargue sin Realtime. */
export const NOTIFICATIONS_CHANGED = 'noteevo:notifications-changed'

function notifyChanged() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))
}

function toNotification(r: Record<string, unknown>): Notification {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    type: r.type as Notification['type'],
    title: String(r.title),
    body: (r.body as string | null) ?? null,
    data: json<Record<string, unknown> | null>(r.data, null),
    is_read: bool(r.is_read),
    created_at: String(r.created_at),
  }
}

export async function getNotifications(): Promise<Notification[]> {
  const db = await getDb()
  const rows = await db.select<Record<string, unknown>>(
    'SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50'
  )
  return rows.map(toNotification)
}

export async function createNotification(n: {
  type: 'task_reminder'
  title: string
  body: string | null
  data: Record<string, unknown> | null
}): Promise<void> {
  const db = await getDb()
  await db.execute(
    'INSERT INTO notifications (id, type, title, body, data, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [newId(), n.type, n.title, n.body, n.data ? JSON.stringify(n.data) : null, now()]
  )
  notifyChanged()
}

export async function markAsRead(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('UPDATE notifications SET is_read = 1 WHERE id = ?', [id])
}

export async function markAllRead(): Promise<void> {
  const db = await getDb()
  await db.execute('UPDATE notifications SET is_read = 1 WHERE is_read = 0')
}

export async function deleteNotification(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM notifications WHERE id = ?', [id])
}
