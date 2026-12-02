import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Tag } from '@/types'

// Base mínima en memoria con la misma interfaz que lib/db/tags.
const db = vi.hoisted(() => ({ tags: [] as Tag[], links: [] as [string, string][] }))
vi.mock('@/lib/db/tags', async (orig) => {
  const actual = await orig<typeof import('@/lib/db/tags')>()
  return {
    tagKey: actual.tagKey,
    getTagsByNote: vi.fn(async (noteId: string) =>
      db.tags.filter((t) => db.links.some(([n, id]) => n === noteId && id === t.id))),
    addTagToNote: vi.fn(async (noteId: string, tagId: string) => { db.links.push([noteId, tagId]) }),
    removeTagFromNote: vi.fn(async (noteId: string, tagId: string) => {
      db.links = db.links.filter(([n, id]) => !(n === noteId && id === tagId))
    }),
    createTag: vi.fn(async (name: string) => {
      const tag = { id: `t${db.tags.length + 1}`, name: name.trim(), user_id: 'local', created_at: '' }
      db.tags.push(tag)
      return tag
    }),
  }
})

import TagInput from '@/components/editor/TagInput'
import { useTagStore } from '@/store/tagStore'

function seed(names: string[]) {
  db.tags = names.map((name, i) => ({ id: `s${i}`, name, user_id: 'local', created_at: '' }))
  useTagStore.getState().setTags([...db.tags])
}

beforeEach(() => {
  db.links = []
  seed([])
})

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByTestId('tag-open-btn'))
  return screen.findByTestId('tag-input')
}

describe('selector de etiquetas del editor', () => {
  it('sin etiquetas explica cómo crear la primera', async () => {
    const user = userEvent.setup()
    render(<TagInput noteId="n1" />)
    await open(user)
    expect(screen.getByText(/Escribe un nombre y pulsa Enter/)).toBeInTheDocument()
  })

  it('escribir y Enter crea la etiqueta y la muestra en la nota', async () => {
    const user = userEvent.setup()
    render(<TagInput noteId="n1" />)
    const input = await open(user)
    await user.type(input, 'nueva{Enter}')
    expect(await screen.findByRole('button', { name: 'Quitar etiqueta nueva' })).toBeInTheDocument()
    expect(useTagStore.getState().tags.map((t) => t.name)).toContain('nueva')
  })

  it('con "casas" existente, "casa" + Enter crea "casa" (no añade "casas")', async () => {
    const user = userEvent.setup()
    seed(['casas'])
    render(<TagInput noteId="n1" />)
    const input = await open(user)
    await user.type(input, 'casa')
    expect(screen.getByRole('option', { name: /Crear «casa»/ })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('button', { name: 'Quitar etiqueta casa' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Quitar etiqueta casas' })).toBeNull()
  })

  it('las flechas cambian la opción que elige Enter', async () => {
    const user = userEvent.setup()
    seed(['casas'])
    render(<TagInput noteId="n1" />)
    const input = await open(user)
    await user.type(input, 'casa')
    await user.keyboard('{ArrowUp}{Enter}')
    expect(await screen.findByRole('button', { name: 'Quitar etiqueta casas' })).toBeInTheDocument()
  })

  it('si la nota ya la tiene, lo dice', async () => {
    const user = userEvent.setup()
    seed(['casas'])
    db.links = [['n1', 's0']]
    render(<TagInput noteId="n1" />)
    await screen.findByRole('button', { name: 'Quitar etiqueta casas' })
    const input = await open(user)
    await user.type(input, 'Casas')
    expect(screen.getByText('Ya está en esta nota')).toBeInTheDocument()
  })

  it('Esc cierra el panel y se puede quitar una etiqueta', async () => {
    const user = userEvent.setup()
    seed(['casas'])
    db.links = [['n1', 's0']]
    render(<TagInput noteId="n1" />)
    await open(user)
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('tag-input')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Quitar etiqueta casas' }))
    expect(screen.queryByRole('button', { name: 'Quitar etiqueta casas' })).toBeNull()
    expect(within(document.body).queryByText('casas')).toBeNull()
  })
})
