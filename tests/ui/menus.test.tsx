import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/lib/db/notes', () => ({
  trashNote: vi.fn(), toggleFavorite: vi.fn(), createNote: vi.fn(), updateNote: vi.fn(),
}))
vi.mock('@/lib/local-api', () => ({ localFetch: vi.fn() }))

import NoteActionsMenu from '@/components/editor/NoteActionsMenu'
import AiMenuExpanded from '@/components/editor/AiMenuExpanded'
import type { Note } from '@/types'

const note = {
  id: 'n1', user_id: 'local', notebook_id: 'nb1', title: 'Nota', content: {},
  is_favorite: false, is_trashed: false, created_at: '', updated_at: '',
} as Note

describe('NoteActionsMenu', () => {
  it('se maneja con teclado: abrir, recorrer y cerrar devolviendo el foco', async () => {
    const user = userEvent.setup()
    render(<NoteActionsMenu note={note} onExport={vi.fn()} onVersions={vi.fn()} onSaveTemplate={vi.fn()} onMove={vi.fn()} />)
    const trigger = screen.getByRole('button', { name: 'Más opciones' })
    trigger.focus()
    await user.keyboard('{Enter}')
    const menu = await screen.findByRole('menu')
    expect(menu.className).toContain('rounded-float')
    const items = screen.getAllByRole('menuitem')
    await user.keyboard('{ArrowDown}')
    expect(items[1]).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})

describe('AiMenuExpanded', () => {
  it('el submenú Traducir se abre y ofrece Inglés', async () => {
    const user = userEvent.setup()
    render(<AiMenuExpanded editor={null} noteContent="" onSummarize={vi.fn()} onChat={vi.fn()} onSmartTags={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /IA/ }))
    const translate = await screen.findByRole('menuitem', { name: /Traducir/ })
    translate.focus()
    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('menuitem', { name: 'Inglés' })).toBeInTheDocument()
  })
})
