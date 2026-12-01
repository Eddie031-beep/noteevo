'use client'

import { useState } from 'react'
import {
  MoreHorizontal, FolderInput, Copy, LayoutTemplate,
  Download, History, Maximize2, Minimize2, Trash2, Star, Loader2,
} from 'lucide-react'
import { trashNote, toggleFavorite, createNote, updateNote } from '@/lib/db/notes'
import { useNoteStore } from '@/store/noteStore'
import { useUIStore } from '@/store/uiStore'
import type { Note } from '@/types'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface NoteActionsMenuProps {
  note: Note
  onExport: () => void
  onVersions: () => void
  onSaveTemplate: () => void
  onMove: () => void
}

export default function NoteActionsMenu({
  note,
  onExport,
  onVersions,
  onSaveTemplate,
  onMove,
}: NoteActionsMenuProps) {
  const [loading, setLoading] = useState<string | null>(null)
  const { updateNote: updateNoteStore, deleteNote, setSelectedNote, addNote } = useNoteStore()
  const { isFocusMode, setFocusMode } = useUIStore()

  const run = async (key: string, fn: () => Promise<void>) => {
    setLoading(key)
    try {
      await fn()
    } catch {
      // error silencioso
    } finally {
      setLoading(null)
    }
  }

  const handleFavorite = () =>
    run('fav', async () => {
      const newVal = !note.is_favorite
      await toggleFavorite(note.id, newVal)
      updateNoteStore(note.id, { is_favorite: newVal })
    })

  const handleDuplicate = () =>
    run('dup', async () => {
      if (!note.notebook_id) return
      const newNote = await createNote(note.notebook_id)
      await updateNote(newNote.id, { title: `${note.title} (copia)`, content: note.content })
      const populated = { ...newNote, title: `${note.title} (copia)`, content: note.content }
      addNote(populated)
      setSelectedNote(populated)
    })

  const handleTrash = () =>
    run('trash', async () => {
      await trashNote(note.id)
      deleteNote(note.id)
    })

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="Más opciones"
          aria-label="Más opciones"
          disabled={loading !== null}
          className="p-1.5 rounded-control text-muted hover:bg-foreground/5 hover:text-foreground data-[state=open]:bg-foreground/5 data-[state=open]:text-foreground transition-colors cursor-pointer disabled:opacity-40 outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          {loading ? <Loader2 size={15} className="animate-spin" /> : <MoreHorizontal size={15} />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={handleFavorite}>
          <Star size={14} className={note.is_favorite ? 'text-accent fill-accent' : ''} />
          {note.is_favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onMove}><FolderInput size={14} /> Mover a…</DropdownMenuItem>
        <DropdownMenuItem onSelect={handleDuplicate}><Copy size={14} /> Duplicar nota</DropdownMenuItem>
        <DropdownMenuItem onSelect={onSaveTemplate}><LayoutTemplate size={14} /> Guardar como plantilla</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onExport}><Download size={14} /> Exportar nota</DropdownMenuItem>
        <DropdownMenuItem onSelect={onVersions}><History size={14} /> Historial de versiones</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setFocusMode(!isFocusMode)}>
          {isFocusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          {isFocusMode ? 'Salir del modo enfoque' : 'Modo enfoque'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="danger" onSelect={handleTrash}><Trash2 size={14} /> Mover a papelera</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
