import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import type { Note, Notebook, UserProfile } from '@/types'

const getNoteById = vi.fn<(id: string) => Promise<Note | null>>()
vi.mock('@/lib/db/notes', () => ({ getNoteById: (id: string) => getNoteById(id) }))

const nb = { id: 'nb1', user_id: 'local', name: 'Trabajo', description: null, created_at: '', updated_at: '' } as Notebook
const note = { id: 'n7', notebook_id: 'nb1', title: 'Plan', is_trashed: false } as Note

/** Módulos frescos en cada prueba: la decisión es "una vez por arranque". */
async function load(startView: UserProfile['start_view']) {
  vi.resetModules()
  const { useStartView } = await import('@/hooks/useStartView')
  const { useProfileStore } = await import('@/store/profileStore')
  const { useNotebookStore } = await import('@/store/notebookStore')
  const { useNoteStore } = await import('@/store/noteStore')
  const { useUIStore } = await import('@/store/uiStore')
  useUIStore.setState({ currentView: 'home' })
  useNoteStore.setState({ selectedNote: null })
  useNotebookStore.setState({ notebooks: [nb], selectedNotebook: null })
  useProfileStore.setState({ profile: { start_view: startView } as UserProfile })
  return { useStartView, useNotebookStore, useNoteStore, useUIStore }
}

beforeEach(() => {
  localStorage.clear()
  getNoteById.mockReset()
})

describe('Al abrir: última nota', () => {
  it('abre la última nota en su libreta', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue(note)
    const s = await load('last-note')
    renderHook(() => s.useStartView())
    await waitFor(() => expect(s.useNoteStore.getState().selectedNote?.id).toBe('n7'))
    expect(s.useNotebookStore.getState().selectedNotebook?.id).toBe('nb1')
    expect(s.useUIStore.getState().currentView).toBe('notebooks')
  })

  it('volver al panel (p. ej. desde Configuración) no vuelve a saltar a la nota', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue(note)
    const s = await load('last-note')
    const first = renderHook(() => s.useStartView())
    await waitFor(() => expect(s.useUIStore.getState().currentView).toBe('notebooks'))
    first.unmount()
    // El usuario va a Configuración y luego elige Calendario.
    s.useUIStore.setState({ currentView: 'calendar' })
    renderHook(() => s.useStartView())
    await new Promise((r) => setTimeout(r, 20))
    expect(getNoteById).toHaveBeenCalledTimes(1)
    expect(s.useUIStore.getState().currentView).toBe('calendar')
  })

  it('con "Inicio" no abre nada', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue(note)
    const s = await load('home')
    renderHook(() => s.useStartView())
    await new Promise((r) => setTimeout(r, 10))
    expect(getNoteById).not.toHaveBeenCalled()
    expect(s.useUIStore.getState().currentView).toBe('home')
  })

  it('si la nota está en la papelera se queda en Inicio', async () => {
    localStorage.setItem('noteevo-last-note', 'n7')
    getNoteById.mockResolvedValue({ ...note, is_trashed: true })
    const s = await load('last-note')
    renderHook(() => s.useStartView())
    await waitFor(() => expect(getNoteById).toHaveBeenCalled())
    expect(s.useUIStore.getState().currentView).toBe('home')
  })
})
