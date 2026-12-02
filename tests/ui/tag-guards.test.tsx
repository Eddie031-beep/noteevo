import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Tag, TagWithCount } from '@/types'

const db = vi.hoisted(() => ({ tags: [] as Tag[], links: [] as [string, string][], counts: [] as TagWithCount[] }))
vi.mock('@/lib/db/tags', async (orig) => {
  const actual = await orig<typeof import('@/lib/db/tags')>()
  return {
    tagKey: actual.tagKey,
    getTagsByNote: vi.fn(async (noteId: string) =>
      db.tags.filter((t) => db.links.some(([n, id]) => n === noteId && id === t.id))),
    addTagToNote: vi.fn(async (noteId: string, tagId: string) => { db.links.push([noteId, tagId]) }),
    removeTagFromNote: vi.fn(async () => {}),
    createTag: vi.fn(),
    getTagsWithCount: vi.fn(async () => db.counts.map((t) => ({ ...t }))),
    renameTag: vi.fn(),
    deleteTagWithRelations: vi.fn(async () => {}),
    getNotesByTag: vi.fn(async () => []),
  }
})

import TagInput from '@/components/editor/TagInput'
import TagsView from '@/components/tags/TagsView'
import { useTagStore } from '@/store/tagStore'
import { createTag, renameTag } from '@/lib/db/tags'

/** createTag que no termina hasta llamar a release(). */
function gatedCreate() {
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  vi.mocked(createTag).mockImplementation(async (name: string) => {
    await gate
    const t = { id: `t-${name}`, name, user_id: 'local', created_at: '2026-12-02T10:00:00' }
    db.tags.push(t)
    return t
  })
  return () => release()
}

beforeEach(() => {
  db.tags = []
  db.links = []
  db.counts = []
  vi.mocked(createTag).mockReset()
  vi.mocked(renameTag).mockReset()
  useTagStore.getState().setTags([])
})

describe('etiquetas: sin duplicados por doble acción', () => {
  it('editor: un segundo Enter mientras crea no crea otra', async () => {
    const user = userEvent.setup()
    const release = gatedCreate()
    render(<TagInput noteId="n1" />)
    await user.click(screen.getByTestId('tag-open-btn'))
    await user.type(await screen.findByTestId('tag-input'), 'doble{Enter}{Enter}')
    release()
    expect(await screen.findByRole('button', { name: 'Quitar etiqueta doble' })).toBeInTheDocument()
    expect(createTag).toHaveBeenCalledTimes(1)
    expect(useTagStore.getState().tags).toHaveLength(1)
  })

  it('vista: doble clic en Crear crea una sola etiqueta', async () => {
    const user = userEvent.setup()
    const release = gatedCreate()
    render(<TagsView />)
    await user.click(await screen.findByRole('button', { name: 'Crear etiqueta' }))
    await user.type(screen.getByLabelText('Nombre de la etiqueta'), 'viaje')
    const crear = screen.getByRole('button', { name: 'Crear' })
    await user.click(crear)
    await user.click(crear)
    release()
    expect(await screen.findByRole('button', { name: /^viaje/ })).toBeInTheDocument()
    expect(createTag).toHaveBeenCalledTimes(1)
  })
})

describe('vista Etiquetas: renombrar que falla', () => {
  it('perder el foco mientras guarda no cierra el campo; queda el error y lo escrito', async () => {
    const user = userEvent.setup()
    db.counts = [
      { id: 'a', name: 'casa', note_count: 2, created_at: '2026-12-01T10:00:00' } as TagWithCount,
      { id: 'b', name: 'trabajo', note_count: 0, created_at: '2026-12-01T10:00:00' } as TagWithCount,
    ]
    let fail!: () => void
    vi.mocked(renameTag).mockImplementation(
      () => new Promise((_, reject) => { fail = () => reject(new Error('Ya existe una etiqueta con ese nombre')) })
    )
    render(<TagsView />)
    await screen.findByRole('button', { name: /^trabajo/ })
    screen.getByRole('button', { name: 'Opciones de trabajo' }).focus()
    await user.keyboard('{Enter}')
    await user.click(await screen.findByRole('menuitem', { name: 'Renombrar' }))
    const input = screen.getByLabelText('Nuevo nombre de trabajo')
    await user.clear(input)
    await user.type(input, 'casa{Enter}')
    // Chromium dispara blur al deshabilitar el campo enfocado; jsdom no: se simula.
    fireEvent.blur(input)
    fail()
    expect(await screen.findByText('Ya existe una etiqueta con ese nombre')).toBeInTheDocument()
    expect(screen.getByLabelText('Nuevo nombre de trabajo')).toHaveValue('casa')
  })
})
