import { getDb } from './driver'

export interface UserStats {
  total_notes: number
  total_notebooks: number
  total_tags: number
  total_tasks: number
  pending_tasks: number
  total_attachments: number
  notes_this_week: number
  /** Siempre 0: Spaces no existe en la versión local. Se conserva por compatibilidad. */
  spaces_count: number
}

export interface ActivityPoint {
  day: string
  count: number
}

export interface TopTag {
  name: string
  count: number
}

export interface TopNotebook {
  name: string
  count: number
}

export interface DashboardExtras {
  activity_7d: ActivityPoint[]
  top_tags: TopTag[]
  top_notebooks: TopNotebook[]
}

const DAY_MS = 24 * 60 * 60 * 1000

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export async function getUserStats(): Promise<UserStats> {
  const db = await getDb()
  const weekAgo = new Date(Date.now() - 7 * DAY_MS).toISOString()
  const [r] = await db.select<Record<string, number>>(
    `SELECT
       (SELECT COUNT(*) FROM notes WHERE is_trashed = 0) AS total_notes,
       (SELECT COUNT(*) FROM notebooks) AS total_notebooks,
       (SELECT COUNT(*) FROM tags) AS total_tags,
       (SELECT COUNT(*) FROM tasks) AS total_tasks,
       (SELECT COUNT(*) FROM tasks WHERE is_completed = 0) AS pending_tasks,
       (SELECT COUNT(*) FROM attachments) AS total_attachments,
       (SELECT COUNT(*) FROM notes WHERE is_trashed = 0 AND created_at >= ?) AS notes_this_week`,
    [weekAgo]
  )
  return {
    total_notes: Number(r.total_notes),
    total_notebooks: Number(r.total_notebooks),
    total_tags: Number(r.total_tags),
    total_tasks: Number(r.total_tasks),
    pending_tasks: Number(r.pending_tasks),
    total_attachments: Number(r.total_attachments),
    notes_this_week: Number(r.notes_this_week),
    spaces_count: 0,
  }
}

export async function getDashboardExtras(): Promise<DashboardExtras> {
  const db = await getDb()
  const today = new Date()
  const days = Array.from({ length: 7 }, (_, i) => isoDay(new Date(today.getTime() - (6 - i) * DAY_MS)))

  const activityRows = await db.select<{ day: string; count: number }>(
    `SELECT substr(updated_at, 1, 10) AS day, COUNT(*) AS count
       FROM notes WHERE is_trashed = 0 AND substr(updated_at, 1, 10) >= ?
      GROUP BY day`,
    [days[0]]
  )
  const byDay = new Map(activityRows.map((r) => [r.day, Number(r.count)]))

  const topTags = await db.select<TopTag>(
    `SELECT t.name AS name, COUNT(n.id) AS count
       FROM tags t
       JOIN note_tags nt ON nt.tag_id = t.id
       JOIN notes n ON n.id = nt.note_id AND n.is_trashed = 0
      GROUP BY t.id ORDER BY count DESC, t.name ASC LIMIT 5`
  )
  const topNotebooks = await db.select<TopNotebook>(
    `SELECT nb.name AS name, COUNT(n.id) AS count
       FROM notebooks nb
       JOIN notes n ON n.notebook_id = nb.id AND n.is_trashed = 0
      GROUP BY nb.id ORDER BY count DESC, nb.name ASC LIMIT 5`
  )

  return {
    activity_7d: days.map((day) => ({ day, count: byDay.get(day) ?? 0 })),
    top_tags: topTags.map((t) => ({ name: t.name, count: Number(t.count) })),
    top_notebooks: topNotebooks.map((t) => ({ name: t.name, count: Number(t.count) })),
  }
}
