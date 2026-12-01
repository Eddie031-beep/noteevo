import { getDb } from './driver'
import { bool, newId, now } from './rows'
import type { Task } from '@/types'

export type TaskWithContext = Task & {
  notes: {
    title: string
    notebook_id: string | null
    notebooks: { id: string; name: string } | null
  } | null
}

type TaskRow = Record<string, unknown>

const UPDATABLE = [
  'title', 'description', 'due_date', 'start_time', 'end_time', 'priority',
  'is_flagged', 'reminder_at', 'reminder_7days_sent', 'reminder_1day_sent',
] as const

type TaskUpdate = Partial<Pick<Task, (typeof UPDATABLE)[number]>>

function toTask(r: TaskRow): Task {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    note_id: (r.note_id as string | null) ?? null,
    title: String(r.title),
    description: (r.description as string | null) ?? null,
    due_date: (r.due_date as string | null) ?? null,
    start_time: (r.start_time as string | null) ?? null,
    end_time: (r.end_time as string | null) ?? null,
    reminder_at: (r.reminder_at as string | null) ?? null,
    priority: (r.priority as Task['priority']) ?? 'medium',
    is_flagged: bool(r.is_flagged),
    is_completed: bool(r.is_completed),
    completed_at: (r.completed_at as string | null) ?? null,
    created_at: String(r.created_at),
    reminder_7days_sent: bool(r.reminder_7days_sent),
    reminder_1day_sent: bool(r.reminder_1day_sent),
  }
}

export async function getTasks(): Promise<Task[]> {
  const db = await getDb()
  const rows = await db.select<TaskRow>('SELECT * FROM tasks ORDER BY created_at DESC')
  return rows.map(toTask)
}

export async function getPendingTaskCount(): Promise<number> {
  const db = await getDb()
  const [row] = await db.select<{ c: number }>('SELECT COUNT(*) AS c FROM tasks WHERE is_completed = 0')
  return Number(row?.c ?? 0)
}

export async function getTasksWithNotebook(): Promise<TaskWithContext[]> {
  const db = await getDb()
  const rows = await db.select<TaskRow>(
    `SELECT t.*, n.title AS note_title, n.notebook_id AS note_notebook_id,
            nb.id AS nb_id, nb.name AS nb_name
       FROM tasks t
       LEFT JOIN notes n ON n.id = t.note_id
       LEFT JOIN notebooks nb ON nb.id = n.notebook_id
      ORDER BY t.created_at DESC`
  )
  return rows.map((r) => ({
    ...toTask(r),
    notes: r.note_title == null
      ? null
      : {
          title: String(r.note_title),
          notebook_id: (r.note_notebook_id as string | null) ?? null,
          notebooks: r.nb_id == null ? null : { id: String(r.nb_id), name: String(r.nb_name) },
        },
  }))
}

export async function createTask(
  title: string,
  opts: Partial<Pick<Task, 'description' | 'due_date' | 'start_time' | 'end_time' | 'priority' | 'note_id' | 'is_flagged'>> = {}
): Promise<Task> {
  const db = await getDb()
  const id = newId()
  await db.execute(
    `INSERT INTO tasks (id, title, description, due_date, start_time, end_time, priority, note_id, is_flagged, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id, title, opts.description ?? null, opts.due_date ?? null, opts.start_time ?? null,
      opts.end_time ?? null, opts.priority ?? 'medium', opts.note_id ?? null,
      opts.is_flagged ? 1 : 0, now(),
    ]
  )
  const [row] = await db.select<TaskRow>('SELECT * FROM tasks WHERE id = ?', [id])
  return toTask(row)
}

export async function updateTask(id: string, updates: TaskUpdate): Promise<void> {
  const keys = UPDATABLE.filter((k) => k in updates)
  if (keys.length === 0) return
  const db = await getDb()
  const values = keys.map((k) => {
    const v = updates[k]
    return typeof v === 'boolean' ? (v ? 1 : 0) : v ?? null
  })
  await db.execute(
    `UPDATE tasks SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`,
    [...values, id]
  )
}

export async function toggleTaskComplete(id: string, is_completed: boolean): Promise<void> {
  const db = await getDb()
  await db.execute('UPDATE tasks SET is_completed = ?, completed_at = ? WHERE id = ?', [
    is_completed ? 1 : 0, is_completed ? now() : null, id,
  ])
}

export async function deleteTask(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM tasks WHERE id = ?', [id])
}
