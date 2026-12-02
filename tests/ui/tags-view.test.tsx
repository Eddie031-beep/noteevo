import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TagWithCount } from '@/types'

const db = vi.hoisted(() => ({ tags: [] as { id: string; name: string; created_at: string; note_count: number }[] }))
vi.mock('@/lib/db/tags', () => ({
  getTagsWithCount: vi.fn(async () => db.tags.map((t) => ({ ...t }))),
  createTag: vi.fn(async (name: string) => {
    const t = { id: `t${db.tags.length + 1}`, name: name.trim(), created_at: '2026-12-02T10:00:00', note_count: 0 }
    db.tags.push(t)
    return { id: t.id, name: t.name, created_at: t.created_at, user_id: 'local' }
  }),
  renameTag: vi.fn(async (id: string, name: string) => {
    if (db.tags.some((t) => t.id !== id && t.name.toLowerCase() === name.trim().toLowerCase())) {
      throw new Error('Ya existe una etiqueta con ese nombre')
    }
    db.tags = db.tags.map((t) => (t.id === id ? { ...t, name: name.trim() } : t))
  }),
  deleteTagWithRelations: vi.fn(async (id: string) => { db.tags = db.tags.filter((t) => t.id !== id) }),
  getNotesByTag: vi.fn(async () => []),
  removeTagFromNote: vi.fn(async () => {}),
}))

import TagsView from '@/components/tags/TagsView'

const tag = (id: string, name: string, note_count: number): TagWithCount =>
  ({ id, name, note_count, created_at: '2026-12-01T10:00:00' }) as TagWithCount

beforeEach(() => { db.tags = [] })

async function openMenu(user: ReturnType<typeof userEvent.setup>, name: string) {
  screen.getByRole('button', { name: `Opciones de ${name}` }).focus()
  await user.keyboard('{Enter}')
  return screen.findByRole('menu')
}

describe('vista Etiquetas', () => {
  it('vacía: invita a crear la primera y la crea en línea', async () => {
    const user = userEvent.setup()
    render(<TagsView />)
    await user.click(await screen.findByRole('button', { name: 'Crear etiqueta' }))
    await user.type(screen.getByLabelText('Nombre de la etiqueta'), 'viaje{Enter}')
    expect(await screen.findByRole('button', { name: /^viaje/ })).toBeInTheDocument()
  })

  it('la cabecera tiene "Nueva etiqueta"', async () => {
    const user = userEvent.setup()
    db.tags = [tag('a', 'casa', 2)]
    render(<TagsView />)
    await screen.findByRole('button', { name: /^casa/ })
    await user.click(screen.getByRole('button', { name: 'Nueva etiqueta' }))
    expect(screen.getByLabelText('Nombre de la etiqueta')).toHaveFocus()
  })

  it('menú de la fila: Renombrar con Enter guarda', async () => {
    const user = userEvent.setup()
    db.tags = [tag('a', 'casa', 2)]
    render(<TagsView />)
    await screen.findByRole('button', { name: /^casa/ })
    await openMenu(user, 'casa')
    await user.click(screen.getByRole('menuitem', { name: 'Renombrar' }))
    const input = screen.getByLabelText('Nuevo nombre de casa')
    await user.clear(input)
    await user.type(input, 'hogar{Enter}')
    expect(await screen.findByRole('button', { name: /^hogar/ })).toBeInTheDocument()
  })

  it('renombrar a un nombre usado muestra el error', async () => {
    const user = userEvent.setup()
    db.tags = [tag('a', 'casa', 2), tag('b', 'trabajo', 0)]
    render(<TagsView />)
    await screen.findByRole('button', { name: /^trabajo/ })
    await openMenu(user, 'trabajo')
    await user.click(screen.getByRole('menuitem', { name: 'Renombrar' }))
    const input = screen.getByLabelText('Nuevo nombre de trabajo')
    await user.clear(input)
    await user.type(input, 'Casa{Enter}')
    expect(await screen.findByText('Ya existe una etiqueta con ese nombre')).toBeInTheDocument()
  })

  it('Eliminar pide confirmación diciendo de cuántas notas se quita', async () => {
    const user = userEvent.setup()
    db.tags = [tag('a', 'casa', 1)]
    render(<TagsView />)
    await screen.findByRole('button', { name: /^casa/ })
    await openMenu(user, 'casa')
    await user.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Eliminar etiqueta' })
    expect(dialog).toHaveTextContent('Se quitará de 1 nota')
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(screen.queryByRole('button', { name: /^casa/ })).toBeNull()
  })
})
