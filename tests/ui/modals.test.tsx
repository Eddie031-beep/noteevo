import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/lib/db/notes', () => ({ updateNote: vi.fn(), getAllNotesWithNotebook: vi.fn(async () => []) }))
vi.mock('@/lib/db/notebooks', () => ({ getNotebooks: vi.fn(async () => []) }))

import MoveNoteModal from '@/components/notes/MoveNoteModal'
import TaskModal from '@/components/tasks/TaskModal'
import type { Note } from '@/types'

const note = { id: 'n1', user_id: 'local', notebook_id: 'nb1', title: 'Nota', content: {}, is_favorite: false, is_trashed: false, created_at: '', updated_at: '' } as Note

describe('Ventanas sobre Dialog', () => {
  it('MoveNoteModal: rol dialog con nombre, foco dentro y Esc cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<MoveNoteModal note={note} onMoved={vi.fn()} onClose={onClose} />)
    const dialog = await screen.findByRole('dialog', { name: /Mover/ })
    expect(dialog.className).toContain('rounded-window')
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('TaskModal: rol dialog con nombre y Esc cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TaskModal onClose={onClose} onSave={vi.fn()} />)
    const dialog = await screen.findByRole('dialog', { name: /tarea/i })
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})
