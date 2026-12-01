import { getDb } from './driver'
import { json, newId, now } from './rows'

export interface NoteVersion {
  id: string
  note_id: string
  user_id: string
  title: string
  content: Record<string, unknown>
  version_number: number
  created_at: string
}

const MAX_VERSIONS = 20

export async function getVersions(noteId: string): Promise<NoteVersion[]> {
  const db = await getDb()
  const rows = await db.select<Record<string, unknown>>(
    'SELECT * FROM note_versions WHERE note_id = ? ORDER BY version_number DESC LIMIT ?',
    [noteId, MAX_VERSIONS]
  )
  return rows.map((r) => ({
    id: String(r.id),
    note_id: String(r.note_id),
    user_id: String(r.user_id),
    title: String(r.title),
    content: json<Record<string, unknown>>(r.content, {}),
    version_number: Number(r.version_number),
    created_at: String(r.created_at),
  }))
}

export async function saveVersion(
  noteId: string,
  title: string,
  content: Record<string, unknown>,
  versionNumber: number
): Promise<void> {
  const db = await getDb()
  await db.execute(
    `INSERT INTO note_versions (id, note_id, title, content, version_number, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newId(), noteId, title, JSON.stringify(content), versionNumber, now()]
  )
  // Mantener máximo 20 versiones — eliminar las más antiguas
  await db.execute(
    `DELETE FROM note_versions WHERE note_id = ? AND id NOT IN (
       SELECT id FROM note_versions WHERE note_id = ? ORDER BY version_number DESC LIMIT ?
     )`,
    [noteId, noteId, MAX_VERSIONS]
  )
}

export async function deleteVersion(versionId: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM note_versions WHERE id = ?', [versionId])
}

export async function getVersionCount(noteId: string): Promise<number> {
  const db = await getDb()
  const [row] = await db.select<{ c: number }>(
    'SELECT COUNT(*) AS c FROM note_versions WHERE note_id = ?', [noteId]
  )
  return Number(row?.c ?? 0)
}
