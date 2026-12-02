'use client'

import { useEffect } from 'react'
import { getNoteById } from '@/lib/db/notes'
import { lastNoteId } from '@/lib/prefs/usage'
import { useProfileStore } from '@/store/profileStore'
import { useNotebookStore } from '@/store/notebookStore'
import { useNoteStore } from '@/store/noteStore'
import { useUIStore } from '@/store/uiStore'

/**
 * Una vez por arranque de la app (nivel de módulo, no por montaje): el panel se
 * desmonta al ir a Configuración y al volver no debe saltar otra vez a la nota.
 */
let decided = false

/**
 * "Al abrir: Última nota" (Ajustes > General). Se decide una sola vez por
 * arranque, cuando ya hay perfil y libretas cargados; después el usuario
 * navega libremente.
 */
export function useStartView(): void {
  const startView = useProfileStore((s) => s.profile?.start_view)
  const notebooks = useNotebookStore((s) => s.notebooks)

  useEffect(() => {
    if (decided || !startView) return
    if (startView !== 'last-note') { decided = true; return }
    if (notebooks.length === 0) return
    decided = true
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
