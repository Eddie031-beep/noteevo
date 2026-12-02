'use client'

import { useEffect, useRef } from 'react'
import { getNoteById } from '@/lib/db/notes'
import { lastNoteId } from '@/lib/prefs/usage'
import { useProfileStore } from '@/store/profileStore'
import { useNotebookStore } from '@/store/notebookStore'
import { useNoteStore } from '@/store/noteStore'
import { useUIStore } from '@/store/uiStore'

/**
 * "Al abrir: Última nota" (Ajustes > General). Se decide una sola vez por
 * arranque, cuando ya hay perfil y libretas cargados; después el usuario
 * navega libremente.
 */
export function useStartView(): void {
  const startView = useProfileStore((s) => s.profile?.start_view)
  const notebooks = useNotebookStore((s) => s.notebooks)
  const decided = useRef(false)

  useEffect(() => {
    if (decided.current || !startView) return
    if (startView !== 'last-note') { decided.current = true; return }
    if (notebooks.length === 0) return
    decided.current = true
    const id = lastNoteId()
    if (!id) return
    getNoteById(id)
      .then((note) => {
        if (!note || note.is_trashed) return
        const notebook = notebooks.find((n) => n.id === note.notebook_id)
        if (!notebook) return
        useNotebookStore.getState().setSelectedNotebook(notebook)
        useNoteStore.getState().setSelectedNote(note)
        useUIStore.getState().setCurrentView('notebooks')
      })
      .catch(() => { /* se queda en Inicio */ })
  }, [startView, notebooks])
}
