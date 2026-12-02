import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import type { Note, Notebook, UserProfile } from '@/types'

const getNoteById = vi.fn<(id: string) => Promise<Note | null>>()
vi.mock('@/lib/db/notes', () => ({ getNoteById: (id: string) => getNoteById(id) }))

import { useStartView } from '@/hooks/useStartView'
import { useProfileStore } from '@/store/profileStore'
import { useNotebookStore } from '@/store/notebookStore'
import { useNoteStore } from '@/store/noteStore'
import { useUIStore } from '@/store/uiStore'

const nb = { id: 'nb1', user_id: 'local', name: 'Trabajo', description: null, created_at: '', updated_at: '' } as Notebook
const note = { id: 'n7', notebook_id: 'nb1', title: 'Plan', is_trashed: false } as Note

beforeEach(() => {
  localStorage.clear()
  getNoteById.mockReset()
  useUIStore.setState({ currentView: 'home' })
  useNoteStore.setState({ selectedNote: null })
  useNotebookStore.setState({ notebooks: [nb], selectedNotebook: null })
})

describe('Al abrir: última nota', () => {
  it('abre la última nota en su libreta', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue(note)
    useProfileStore.setState({ profile: { start_view: 'last-note' } as UserProfile })
    renderHook(() => useStartView())
    await waitFor(() => expect(useNoteStore.getState().selectedNote?.id).toBe('n7'))
    expect(useNotebookStore.getState().selectedNotebook?.id).toBe('nb1')
    expect(useUIStore.getState().currentView).toBe('notebooks')
  })

  it('con "Inicio" no abre nada', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue(note)
    useProfileStore.setState({ profile: { start_view: 'home' } as UserProfile })
    renderHook(() => useStartView())
    await new Promise((r) => setTimeout(r, 10))
    expect(getNoteById).not.toHaveBeenCalled()
    expect(useUIStore.getState().currentView).toBe('home')
  })

  it('si la nota está en la papelera se queda en Inicio', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue({ ...note, is_trashed: true })
    useProfileStore.setState({ profile: { start_view: 'last-note' } as UserProfile })
    renderHook(() => useStartView())
    await waitFor(() => expect(getNoteById).toHaveBeenCalled())
    expect(useUIStore.getState().currentView).toBe('home')
  })
})
