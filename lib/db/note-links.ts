import { getDb } from './driver'

export interface BacklinkNote {
  id: string
  title: string
  notebook_id: string | null
  updated_at: string
}

export async function syncNoteLinks(sourceNoteId: string, targetNoteIds: string[]): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM note_links WHERE source_note_id = ?', [sourceNoteId])
  for (const targetId of new Set(targetNoteIds)) {
    await db.execute(
      `INSERT OR IGNORE INTO note_links (source_note_id, target_note_id)
       SELECT ?, id FROM notes WHERE id = ?`,
      [sourceNoteId, targetId]
    )
  }
}

export async function getBacklinks(noteId: string): Promise<BacklinkNote[]> {
  const db = await getDb()
  return db.select<BacklinkNote>(
    `SELECT n.id, n.title, n.notebook_id, n.updated_at
       FROM note_links l JOIN notes n ON n.id = l.source_note_id
      WHERE l.target_note_id = ? AND n.is_trashed = 0
      ORDER BY n.updated_at DESC`,
    [noteId]
  )
}
