import { isTauri } from '@/lib/db/driver'
import { getTasks, updateTask } from '@/lib/db/tasks'
import { createNotification } from '@/lib/db/notifications'
import { getProfile } from '@/lib/db/settings'
import { dueReminders, reminderText } from './due'

const CHECK_EVERY_MS = 60_000

async function notifyNative(title: string, body: string): Promise<void> {
  if (!isTauri()) return
  const { isPermissionGranted, requestPermission, sendNotification } = await import(
    '@tauri-apps/plugin-notification'
  )
  let granted = await isPermissionGranted()
  if (!granted) granted = (await requestPermission()) === 'granted'
  if (granted) sendNotification({ title, body })
}

let inFlight: Promise<void> | null = null

/** Evita dos revisiones a la vez (p. ej. el doble efecto de StrictMode): avisarían dos veces. */
export function checkReminders(now = new Date()): Promise<void> {
  if (!inFlight) {
    inFlight = runCheck(now).finally(() => {
      inFlight = null
    })
  }
  return inFlight
}

async function runCheck(now: Date): Promise<void> {
  const [tasks, prefs] = await Promise.all([getTasks(), getProfile()])
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const opts = { remind7d: prefs.remind_7d ?? true, remind1d: prefs.remind_1d ?? true }
  for (const r of dueReminders(tasks, now, opts)) {
    const task = byId.get(r.taskId)
    if (!task?.due_date) continue
    const text = reminderText(task.title, r.daysLeft, task.due_date)
    // Marcar primero: si la notificación falla, no se repite en bucle.
    await updateTask(task.id, r.kind === '1d'
      ? { reminder_1day_sent: true, reminder_7days_sent: true }
      : { reminder_7days_sent: true })
    await createNotification({
      type: 'task_reminder',
      title: text.title,
      body: text.body,
      data: { taskId: task.id },
    })
    if (prefs.native_notifications ?? true) await notifyNative(text.title, text.body).catch(() => {})
  }
}

/** Revisa al arrancar y cada minuto. Devuelve la función para detenerlo. */
export function startReminderLoop(): () => void {
  const run = () => { void checkReminders().catch(() => {}) }
  run()
  const timer = setInterval(run, CHECK_EVERY_MS)
  return () => clearInterval(timer)
}
