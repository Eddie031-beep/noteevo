// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { createNotebook } from '@/lib/db/notebooks'
import { createNote, updateNote, trashNote } from '@/lib/db/notes'
import { createTag, addTagToNote } from '@/lib/db/tags'
import { createTask } from '@/lib/db/tasks'
import { searchNotes, searchNotesAdvanced } from '@/lib/db/search'
import { getUserStats, getDashboardExtras } from '@/lib/db/stats'

beforeEach(async () => { await createTestDb() })
afterEach(() => setDbForTests(null))

const doc = (text: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
})

describe('búsqueda local', () => {
  it('prioriza coincidencias en el título y busca en el cuerpo', async () => {
    const nb = await createNotebook('X')
    const title = await createNote(nb.id, 'Recetas')
    const body = await createNote(nb.id, 'Cocina')
    await new Promise((r) => setTimeout(r, 5))
    // la del cuerpo queda como la más reciente: el orden debe venir del título
    await updateNote(body.id, { content: doc('mis recetas favoritas') })
    const res = await searchNotes('RECET')
    expect(res.map((n) => n.id)).toEqual([title.id, body.id])
  })

  it('escapa comodines de LIKE', async () => {
    const nb = await createNotebook('X')
    await createNote(nb.id, 'sin comodines')
    const pct = await createNote(nb.id, 'subió 100% hoy')
    expect((await searchNotes('%')).map((n) => n.id)).toEqual([pct.id])
    expect(await searchNotes('_')).toHaveLength(0)
  })

  it('excluye la papelera y una consulta vacía devuelve []', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id, 'Borrador')
    await trashNote(n.id)
    expect(await searchNotes('Borrador')).toHaveLength(0)
    expect(await searchNotes('   ')).toEqual([])
  })

  it('filtros avanzados: todos los tags, libreta y favoritos', async () => {
    const a = await createNotebook('A')
    const b = await createNotebook('B')
    const n1 = await createNote(a.id, 'uno')
    const n2 = await createNote(a.id, 'dos')
    await createNote(b.id, 'tres')
    const t1 = await createTag('t1')
    const t2 = await createTag('t2')
    await addTagToNote(n1.id, t1.id)
    await addTagToNote(n1.id, t2.id)
    await addTagToNote(n2.id, t1.id)
    const both = await searchNotesAdvanced({ query: '', tagIds: [t1.id, t2.id] })
    expect(both.map((n) => n.id)).toEqual([n1.id])
    const inA = await searchNotesAdvanced({ query: '', notebookId: a.id })
    expect(inA).toHaveLength(2)
    expect(await searchNotesAdvanced({ query: '', isFavorite: true })).toHaveLength(0)
  })
})

describe('estadísticas locales', () => {
  it('cuenta notas, libretas, tags y tareas pendientes', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    const t = await createTag('a')
    await addTagToNote(n.id, t.id)
    await createTask('pendiente')
    const s = await getUserStats()
    expect(s).toMatchObject({
      total_notes: 1, total_notebooks: 1, total_tags: 1, total_tasks: 1,
      pending_tasks: 1, total_attachments: 0, notes_this_week: 1, spaces_count: 0,
    })
  })

  it('actividad de 7 días con días vacíos y top de tags/libretas', async () => {
    const nb = await createNotebook('Ideas')
    const n = await createNote(nb.id)
    const t = await createTag('arte')
    await addTagToNote(n.id, t.id)
    const e = await getDashboardExtras()
    expect(e.activity_7d).toHaveLength(7)
    expect(e.activity_7d[6].count).toBe(1)
    expect(e.activity_7d[6].day).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(e.top_tags).toEqual([{ name: 'arte', count: 1 }])
    expect(e.top_notebooks).toEqual([{ name: 'Ideas', count: 1 }])
  })
})
