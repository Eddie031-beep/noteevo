import { getDb } from './driver'
import { newId, now, LOCAL_USER_ID } from './rows'
import { getFileStore } from './files'
import type { Attachment } from '@/types'

export type AttachmentWithNote = Attachment & {
  notes: { title: string } | null
}

export async function getAllAttachments(): Promise<AttachmentWithNote[]> {
  const db = await getDb()
  const rows = await db.select<Attachment & { note_title: string | null }>(
    `SELECT a.*, n.title AS note_title
       FROM attachments a LEFT JOIN notes n ON n.id = a.note_id
      ORDER BY a.created_at DESC`
  )
  return rows.map(({ note_title, ...a }) => ({
    ...a,
    notes: note_title == null ? null : { title: note_title },
  }))
}

export async function getAttachments(noteId: string): Promise<Attachment[]> {
  const db = await getDb()
  return db.select<Attachment>(
    'SELECT * FROM attachments WHERE note_id = ? ORDER BY created_at DESC',
    [noteId]
  )
}

export async function uploadAttachment(
  noteId: string,
  file: File,
  onProgress: (pct: number) => void
): Promise<Attachment> {
  onProgress(10)
  const { path } = await getFileStore().save(file, 'attachments')
  onProgress(90)
  const attachment: Attachment = {
    id: newId(),
    user_id: LOCAL_USER_ID,
    note_id: noteId,
    file_name: file.name,
    file_type: file.type || null,
    file_size: file.size,
    storage_path: path,
    created_at: now(),
  }
  const db = await getDb()
  await db.execute(
    `INSERT INTO attachments (id, note_id, file_name, file_type, file_size, storage_path, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [attachment.id, noteId, attachment.file_name, attachment.file_type, attachment.file_size, path, attachment.created_at]
  )
  onProgress(100)
  return attachment
}

export async function deleteAttachment(id: string, storagePath: string): Promise<void> {
  await getFileStore().remove(storagePath)
  const db = await getDb()
  await db.execute('DELETE FROM attachments WHERE id = ?', [id])
}

export function getAttachmentUrl(storagePath: string): string {
  return getFileStore().urlFor(storagePath)
}

/** Descarga un adjunto con "Guardar como". Devuelve la ruta o null si se cancela. */
export async function downloadAttachment(storagePath: string, fileName: string): Promise<string | null> {
  const { saveBytesAs } = await import('@/lib/files/save-as')
  const bytes = await getFileStore().read(storagePath)
  return saveBytesAs(fileName, bytes)
}

/** Borra los archivos físicos de los adjuntos que cumplan la condición (antes del DELETE en cascada). */
export async function removeAttachmentFiles(where: 'note' | 'notebook', id: string): Promise<void> {
  const db = await getDb()
  const rows = await db.select<{ storage_path: string }>(
    where === 'note'
      ? 'SELECT storage_path FROM attachments WHERE note_id = ?'
      : 'SELECT a.storage_path FROM attachments a JOIN notes n ON n.id = a.note_id WHERE n.notebook_id = ?',
    [id]
  )
  const store = getFileStore()
  for (const r of rows) await store.remove(r.storage_path)
}
