// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests, type SqlDriver } from '@/lib/db/driver'
import { createNotebook, getNotebooks, deleteNotebook } from '@/lib/db/notebooks'
import {
  createNote, getNotesByNotebook, updateNote, trashNote, restoreNote,
  getTrashedNotes, toggleFavorite, getFavoriteNotes, getNoteById,
  getAllNotesWithNotebook, updateNoteTypography,
} from '@/lib/db/notes'
import { syncNoteLinks, getBacklinks } from '@/lib/db/note-links'

let db: SqlDriver
beforeEach(async () => { db = await createTestDb() })
afterEach(() => setDbForTests(null))

const doc = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
})

describe('notas locales', () => {
  it('crea y lee una nota con tipos de la app (objeto y booleanos)', async () => {
    const nb = await createNotebook('Trabajo')
    const n = await createNote(nb.id)
    expect(n.title).toBe('Sin título')
    const [read] = await getNotesByNotebook(nb.id)
    expect(read.id).toBe(n.id)
    expect(read.content).toEqual({})
    expect(read.is_favorite).toBe(false)
    expect(read.is_trashed).toBe(false)
  })

  it('guarda texto hostil y emoji sin alterarlo', async () => {
    const nb = await createNotebook('X')
    const title = `'; DROP TABLE notes; -- "comillas" 100% _x_ 🎉`
    const n = await createNote(nb.id, title)
    expect((await getNoteById(n.id))?.title).toBe(title)
  })

  it('updateNote recalcula content_text con el texto plano', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    await updateNote(n.id, { content: doc('Hola mundo') })
    const [row] = await db.select<{ content_text: string }>(
      'SELECT content_text FROM notes WHERE id = ?', [n.id]
    )
    expect(row.content_text).toBe('Hola mundo')
    expect((await getNoteById(n.id))?.content).toEqual(doc('Hola mundo'))
  })

  it('papelera: trash oculta, restore devuelve', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    await trashNote(n.id)
    expect(await getNotesByNotebook(nb.id)).toHaveLength(0)
    expect((await getTrashedNotes()).map((x) => x.id)).toEqual([n.id])
    await restoreNote(n.id)
    expect(await getNotesByNotebook(nb.id)).toHaveLength(1)
  })

  it('favoritos y join con libreta', async () => {
    const nb = await createNotebook('Ideas')
    const n = await createNote(nb.id, 'A')
    await toggleFavorite(n.id, true)
    expect((await getFavoriteNotes())[0].is_favorite).toBe(true)
    const [withNb] = await getAllNotesWithNotebook()
    expect(withNb.notebooks).toEqual({ name: 'Ideas' })
  })

  it('tipografía por nota: solo cambia los campos presentes', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    await updateNoteTypography(n.id, { fontFamily: 'serif', fontSize: 18 })
    await updateNoteTypography(n.id, { fontSize: null })
    const r = await getNoteById(n.id)
    expect(r?.note_font_family).toBe('serif')
    expect(r?.note_font_size).toBeNull()
  })

  it('borrar libreta borra sus notas', async () => {
    const nb = await createNotebook('X')
    await createNote(nb.id)
    await deleteNotebook(nb.id)
    expect(await getNotebooks()).toHaveLength(0)
    expect(await db.select('SELECT id FROM notes')).toHaveLength(0)
  })

  it('backlinks: syncNoteLinks + getBacklinks', async () => {
    const nb = await createNotebook('X')
    const a = await createNote(nb.id, 'A')
    const b = await createNote(nb.id, 'B')
    await syncNoteLinks(a.id, [b.id])
    const links = await getBacklinks(b.id)
    expect(links.map((l) => l.id)).toEqual([a.id])
    expect(links[0].title).toBe('A')
    await syncNoteLinks(a.id, [])
    expect(await getBacklinks(b.id)).toHaveLength(0)
  })
})

import { getNotebookNoteCounts } from '@/lib/db/notebooks'

describe('conteo de notas por libreta', () => {
  it('cuenta solo las notas fuera de la papelera', async () => {
    const a = await createNotebook('A')
    const b = await createNotebook('B')
    await createNote(a.id)
    const t = await createNote(a.id)
    await trashNote(t.id)
    await createNote(b.id)
    await createNote(b.id)
    expect(await getNotebookNoteCounts()).toEqual({ [a.id]: 1, [b.id]: 2 })
  })
})
