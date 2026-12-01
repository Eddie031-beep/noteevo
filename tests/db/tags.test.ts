// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { createNotebook } from '@/lib/db/notebooks'
import { createNote, trashNote } from '@/lib/db/notes'
import {
  createTag, getTags, addTagToNote, removeTagFromNote, getTagsByNote,
  getTagsWithCount, renameTag, deleteTagWithRelations, getNotesByTag,
} from '@/lib/db/tags'

beforeEach(async () => { await createTestDb() })
afterEach(() => setDbForTests(null))

describe('tags locales', () => {
  it('asigna y quita tags de una nota', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    const t = await createTag('  arte  ')
    expect(t.name).toBe('arte')
    await addTagToNote(n.id, t.id)
    expect((await getTagsByNote(n.id)).map((x) => x.name)).toEqual(['arte'])
    await removeTagFromNote(n.id, t.id)
    expect(await getTagsByNote(n.id)).toHaveLength(0)
  })

  it('getTagsWithCount ignora notas en la papelera', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    const t = await createTag('a')
    await addTagToNote(n.id, t.id)
    expect((await getTagsWithCount())[0].note_count).toBe(1)
    await trashNote(n.id)
    expect((await getTagsWithCount())[0].note_count).toBe(0)
    expect(await getNotesByTag(t.id)).toHaveLength(0)
  })

  it('renombrar valida vacío y borrar elimina relaciones', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    const t = await createTag('a')
    await addTagToNote(n.id, t.id)
    await expect(renameTag(t.id, '   ')).rejects.toThrow('El nombre de la etiqueta no puede estar vacío')
    await renameTag(t.id, 'b')
    expect((await getTags())[0].name).toBe('b')
    await deleteTagWithRelations(t.id)
    expect(await getTags()).toHaveLength(0)
    expect(await getTagsByNote(n.id)).toHaveLength(0)
  })
})
