import { getDb } from './driver'
import { bool, json, newId, now } from './rows'
import { extractTextPreview } from '@/lib/utils/tiptap'
import type { Note } from '@/types'

type NoteRow = Record<string, unknown>

/** Columnas editables de `notes` (whitelist: nunca se interpolan claves ajenas). */
const UPDATABLE = [
  'notebook_id', 'title', 'content', 'is_favorite', 'is_trashed', 'is_pinned',
  'emoji', 'cover_url', 'cover_gradient', 'color',
  'note_font_family', 'note_font_size', 'note_line_height',
] as const

export function toNote(r: NoteRow): Note {
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    notebook_id: (r.notebook_id as string | null) ?? null,
    title: String(r.title),
    content: json<Record<string, unknown>>(r.content, {}),
    is_favorite: bool(r.is_favorite),
    is_trashed: bool(r.is_trashed),
    is_pinned: bool(r.is_pinned),
    emoji: (r.emoji as string | null) ?? null,
    cover_url: (r.cover_url as string | null) ?? null,
    cover_gradient: (r.cover_gradient as string | null) ?? null,
    color: (r.color as string | null) ?? null,
    note_font_family: (r.note_font_family as string | null) ?? null,
    note_font_size: (r.note_font_size as number | null) ?? null,
    note_line_height: (r.note_line_height as number | null) ?? null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

function plainText(content: Record<string, unknown>): string {
  return extractTextPreview(content, Number.MAX_SAFE_INTEGER)
}

async function setFields(id: string, fields: Record<string, unknown>): Promise<void> {
  const keys = Object.keys(fields)
  if (keys.length === 0) return
  const db = await getDb()
  const sets = keys.map((k) => `${k} = ?`).join(', ')
  await db.execute(`UPDATE notes SET ${sets} WHERE id = ?`, [...keys.map((k) => fields[k]), id])
}

export async function getNotesByNotebook(notebookId: string): Promise<Note[]> {
  const db = await getDb()
  const rows = await db.select<NoteRow>(
    'SELECT * FROM notes WHERE notebook_id = ? AND is_trashed = 0 ORDER BY updated_at DESC',
    [notebookId]
  )
  return rows.map(toNote)
}

export async function createNote(notebookId: string, title?: string): Promise<Note> {
  const db = await getDb()
  const ts = now()
  const id = newId()
  await db.execute(
    'INSERT INTO notes (id, notebook_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, notebookId, title?.trim() || 'Sin título', '{}', ts, ts]
  )
  const note = await getNoteById(id)
  if (!note) throw new Error('No se pudo crear la nota')
  return note
}

export async function updateNote(id: string, updates: Partial<Note>): Promise<void> {
  const fields: Record<string, unknown> = {}
  for (const key of UPDATABLE) {
    if (key in updates) fields[key] = (updates as Record<string, unknown>)[key]
  }
  if (updates.content !== undefined) {
    fields.content = JSON.stringify(updates.content)
    fields.content_text = plainText(updates.content)
  }
  fields.updated_at = now()
  await setFields(id, fields)
}

export async function trashNote(id: string): Promise<void> {
  await setFields(id, { is_trashed: 1 })
}

export async function toggleFavorite(id: string, value: boolean): Promise<void> {
  await setFields(id, { is_favorite: value ? 1 : 0 })
}

export async function togglePin(id: string, value: boolean): Promise<void> {
  await setFields(id, { is_pinned: value ? 1 : 0 })
}

export async function updateNoteEmoji(noteId: string, emoji: string | null): Promise<void> {
  await setFields(noteId, { emoji })
}

export async function updateCover(
  noteId: string,
  data: { cover_url?: string | null; cover_gradient?: string | null }
): Promise<void> {
  const fields: Record<string, unknown> = {}
  if ('cover_url' in data) fields.cover_url = data.cover_url ?? null
  if ('cover_gradient' in data) fields.cover_gradient = data.cover_gradient ?? null
  await setFields(noteId, fields)
}

/**
 * Tipografía POR NOTA (Phase 17 id:61). Pasa null en un campo para que la nota
 * vuelva a heredar el default global. Solo se actualizan los campos presentes.
 */
export async function updateNoteTypography(
  noteId: string,
  typography: {
    fontFamily?: string | null
    fontSize?: number | null
    lineHeight?: number | null
  }
): Promise<void> {
  const fields: Record<string, unknown> = {}
  if ('fontFamily' in typography) fields.note_font_family = typography.fontFamily ?? null
  if ('fontSize' in typography) fields.note_font_size = typography.fontSize ?? null
  if ('lineHeight' in typography) fields.note_line_height = typography.lineHeight ?? null
  await setFields(noteId, fields)
}

export async function updateNoteColor(noteId: string, color: string | null): Promise<void> {
  await setFields(noteId, { color })
}

export async function getFavoriteNotes(): Promise<Note[]> {
  const db = await getDb()
  const rows = await db.select<NoteRow>(
    'SELECT * FROM notes WHERE is_favorite = 1 AND is_trashed = 0 ORDER BY updated_at DESC'
  )
  return rows.map(toNote)
}

export async function getTrashedNotes(): Promise<Note[]> {
  const db = await getDb()
  const rows = await db.select<NoteRow>(
    'SELECT * FROM notes WHERE is_trashed = 1 ORDER BY updated_at DESC'
  )
  return rows.map(toNote)
}

export async function restoreNote(id: string): Promise<void> {
  await setFields(id, { is_trashed: 0 })
}

export async function permanentlyDeleteNote(id: string): Promise<void> {
  const { removeAttachmentFiles } = await import('./attachments')
  await removeAttachmentFiles('note', id)
  const db = await getDb()
  await db.execute('DELETE FROM notes WHERE id = ?', [id])
}

export type NoteWithNotebook = Note & {
  notebooks: { name: string } | null
}

export async function getAllNotesWithNotebook(): Promise<NoteWithNotebook[]> {
  const db = await getDb()
  const rows = await db.select<NoteRow>(
    `SELECT n.*, nb.name AS notebook_name
       FROM notes n LEFT JOIN notebooks nb ON nb.id = n.notebook_id
      WHERE n.is_trashed = 0
      ORDER BY n.updated_at DESC`
  )
  return rows.map((r) => ({
    ...toNote(r),
    notebooks: r.notebook_name == null ? null : { name: String(r.notebook_name) },
  }))
}

export async function createQuickNote(notebookId: string, title?: string): Promise<Note> {
  return createNote(notebookId, title)
}

export async function getNoteById(id: string): Promise<Note | null> {
  const db = await getDb()
  const [row] = await db.select<NoteRow>('SELECT * FROM notes WHERE id = ?', [id])
  return row ? toNote(row) : null
}
