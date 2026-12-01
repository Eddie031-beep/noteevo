import { getDb } from './driver'
import { newId, now, LOCAL_USER_ID } from './rows'
import type { Notebook } from '@/types'

export async function getNotebooks(): Promise<Notebook[]> {
  const db = await getDb()
  return db.select<Notebook>('SELECT * FROM notebooks ORDER BY created_at DESC')
}

export async function createNotebook(name: string, description?: string): Promise<Notebook> {
  const db = await getDb()
  const ts = now()
  const notebook: Notebook = {
    id: newId(),
    user_id: LOCAL_USER_ID,
    name,
    description: description ?? null,
    created_at: ts,
    updated_at: ts,
  }
  await db.execute(
    'INSERT INTO notebooks (id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    [notebook.id, notebook.name, notebook.description, ts, ts]
  )
  return notebook
}

export async function deleteNotebook(id: string): Promise<void> {
  const { removeAttachmentFiles } = await import('./attachments')
  await removeAttachmentFiles('notebook', id)
  const db = await getDb()
  await db.execute('DELETE FROM notebooks WHERE id = ?', [id])
}

export async function updateNotebook(id: string, name: string): Promise<void> {
  const db = await getDb()
  await db.execute('UPDATE notebooks SET name = ?, updated_at = ? WHERE id = ?', [name, now(), id])
}

/** Notas (fuera de la papelera) por libreta, en una sola consulta. */
export async function getNotebookNoteCounts(): Promise<Record<string, number>> {
  const db = await getDb()
  const rows = await db.select<{ notebook_id: string; c: number }>(
    `SELECT notebook_id, COUNT(*) AS c FROM notes
      WHERE is_trashed = 0 AND notebook_id IS NOT NULL
      GROUP BY notebook_id`
  )
  return Object.fromEntries(rows.map((r) => [r.notebook_id, Number(r.c)]))
}
