import type { Task } from '@/types'

export type ReminderKind = '7d' | '1d'

export interface DueReminder {
  taskId: string
  kind: ReminderKind
  daysLeft: number
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Días de calendario (hora local) entre hoy y la fecha de vencimiento. */
function daysUntil(dueDate: string, now: Date): number {
  const [y, m, d] = dueDate.slice(0, 10).split('-').map(Number)
  const due = new Date(y, m - 1, d).getTime()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.round((due - today) / DAY_MS)
}

/**
 * Recordatorios pendientes: 7 días antes y 1 día antes del vencimiento.
 * Si una tarea ya está a ≤1 día, solo se manda el aviso urgente (el de 7 días
 * se da por cubierto). Las vencidas y las completadas no avisan. `opts`
 * (Ajustes > General) apaga cada aviso por separado.
 */
export function dueReminders(
  tasks: Task[],
  now: Date,
  opts: { remind7d?: boolean; remind1d?: boolean } = {}
): DueReminder[] {
  const { remind7d = true, remind1d = true } = opts
  const out: DueReminder[] = []
  for (const t of tasks) {
    if (t.is_completed || !t.due_date) continue
    const daysLeft = daysUntil(t.due_date, now)
    if (daysLeft < 0) continue
    if (daysLeft <= 1) {
      if (remind1d && !t.reminder_1day_sent) out.push({ taskId: t.id, kind: '1d', daysLeft })
    } else if (remind7d && daysLeft <= 7 && !t.reminder_7days_sent) {
      out.push({ taskId: t.id, kind: '7d', daysLeft })
    }
  }
  return out
}

export function reminderText(title: string, daysLeft: number, dueDate: string): { title: string; body: string } {
  const date = dueDate.slice(0, 10)
  const when = daysLeft <= 0 ? 'Vence hoy' : daysLeft === 1 ? 'Vence mañana' : `Vence en ${daysLeft} días`
  return { title: `Tarea próxima: ${title}`, body: `${when} (${date})` }
}
