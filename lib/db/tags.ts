import { getDb } from './driver'
import { newId, now, LOCAL_USER_ID } from './rows'
import { toNote } from './notes'
import type { Note, Tag, TagWithCount } from '@/types'

export async function getTags(): Promise<Tag[]> {
  const db = await getDb()
  return db.select<Tag>('SELECT * FROM tags ORDER BY name ASC')
}

/** Clave para comparar nombres: sin espacios a los lados y sin mayúsculas (también Á/á). */
export function tagKey(name: string): string {
  return name.trim().toLocaleLowerCase('es')
}

async function findByName(name: string): Promise<Tag | undefined> {
  const key = tagKey(name)
  return (await getTags()).find((t) => tagKey(t.name) === key)
}

/** Crea la etiqueta, o devuelve la que ya existe con ese nombre (sin duplicados). */
export async function createTag(name: string): Promise<Tag> {
  const existing = await findByName(name)
  if (existing) return existing
  const db = await getDb()
  const tag: Tag = { id: newId(), user_id: LOCAL_USER_ID, name: name.trim(), created_at: now() }
  await db.execute('INSERT INTO tags (id, name, created_at) VALUES (?, ?, ?)', [
    tag.id, tag.name, tag.created_at,
  ])
  return tag
}

export async function deleteTag(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM tags WHERE id = ?', [id])
}

export async function getTagsByNote(noteId: string): Promise<Tag[]> {
  const db = await getDb()
  return db.select<Tag>(
    `SELECT t.* FROM note_tags nt JOIN tags t ON t.id = nt.tag_id
      WHERE nt.note_id = ? ORDER BY t.name ASC`,
    [noteId]
  )
}

export async function addTagToNote(noteId: string, tagId: string): Promise<void> {
  const db = await getDb()
  await db.execute('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)', [noteId, tagId])
}

export async function removeTagFromNote(noteId: string, tagId: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?', [noteId, tagId])
}

export async function getTagsWithCount(): Promise<TagWithCount[]> {
  const db = await getDb()
  const rows = await db.select<TagWithCount>(
    `SELECT t.id, t.name, t.created_at,
            COUNT(n.id) AS note_count
       FROM tags t
       LEFT JOIN note_tags nt ON nt.tag_id = t.id
       LEFT JOIN notes n ON n.id = nt.note_id AND n.is_trashed = 0
      GROUP BY t.id
      ORDER BY t.name ASC`
  )
  return rows.map((r) => ({ ...r, note_count: Number(r.note_count) }))
}

export async function renameTag(id: string, newName: string): Promise<void> {
  const trimmed = newName.trim()
  if (!trimmed) throw new Error('El nombre de la etiqueta no puede estar vacío')
  const clash = await findByName(trimmed)
  if (clash && clash.id !== id) throw new Error('Ya existe una etiqueta con ese nombre')
  const db = await getDb()
  await db.execute('UPDATE tags SET name = ? WHERE id = ?', [trimmed, id])
}

export async function deleteTagWithRelations(id: string): Promise<void> {
  // note_tags tiene ON DELETE CASCADE sobre tag_id
  await deleteTag(id)
}

export async function getNotesByTag(tagId: string): Promise<Note[]> {
  const db = await getDb()
  const rows = await db.select<Record<string, unknown>>(
    `SELECT n.* FROM note_tags nt JOIN notes n ON n.id = nt.note_id
      WHERE nt.tag_id = ? AND n.is_trashed = 0
      ORDER BY n.updated_at DESC`,
    [tagId]
  )
  return rows.map(toNote)
}
