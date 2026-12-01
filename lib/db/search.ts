import { getDb } from './driver'
import { toNote } from './notes'
import type { Note } from '@/types'

/** Escapa los comodines de LIKE (`%`, `_`) y el propio escape. */
function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
}

async function runSearch(where: string[], params: unknown[], query: string | null): Promise<Note[]> {
  const db = await getDb()
  const conds = ['n.is_trashed = 0', ...where]
  const allParams = [...params]
  let order = 'n.updated_at DESC'
  if (query) {
    const p = likePattern(query)
    conds.push("(n.title LIKE ? ESCAPE '\\' OR n.content_text LIKE ? ESCAPE '\\')")
    allParams.push(p, p)
    order = `CASE WHEN n.title LIKE ? ESCAPE '\\' THEN 0 ELSE 1 END, n.updated_at DESC`
    allParams.push(p)
  }
  const rows = await db.select<Record<string, unknown>>(
    `SELECT n.* FROM notes n WHERE ${conds.join(' AND ')} ORDER BY ${order}`,
    allParams
  )
  return rows.map(toNote)
}

export async function searchNotes(query: string): Promise<Note[]> {
  const q = query.trim()
  if (!q) return []
  return runSearch([], [], q)
}

export async function searchNotesAdvanced(params: {
  query: string
  notebookId?: string | null
  tagIds?: string[]
  dateFrom?: string | null
  dateTo?: string | null
  isFavorite?: boolean
}): Promise<Note[]> {
  const where: string[] = []
  const values: unknown[] = []
  if (params.notebookId) {
    where.push('n.notebook_id = ?')
    values.push(params.notebookId)
  }
  const tagIds = [...new Set(params.tagIds ?? [])]
  if (tagIds.length > 0) {
    where.push(
      `(SELECT COUNT(DISTINCT nt.tag_id) FROM note_tags nt
         WHERE nt.note_id = n.id AND nt.tag_id IN (${tagIds.map(() => '?').join(', ')})) = ?`
    )
    values.push(...tagIds, tagIds.length)
  }
  if (params.dateFrom) {
    where.push('substr(n.updated_at, 1, 10) >= ?')
    values.push(params.dateFrom)
  }
  if (params.dateTo) {
    where.push('substr(n.updated_at, 1, 10) <= ?')
    values.push(params.dateTo)
  }
  if (params.isFavorite) where.push('n.is_favorite = 1')
  return runSearch(where, values, params.query.trim() || null)
}
