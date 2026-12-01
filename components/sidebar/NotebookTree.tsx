'use client'

import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChevronRight, FileText, Pencil, X } from 'lucide-react'
import { useDroppable } from '@dnd-kit/core'
import { getNotesByNotebook } from '@/lib/db/notes'
import { cn } from '@/lib/utils/cn'
import type { Note, Notebook } from '@/types'
import { Collapse } from './Collapse'

/**
 * Libreta del panel "Calma": clic abre la libreta, el chevrón despliega sus
 * notas (carga perezosa), conteo a la derecha, renombrar/eliminar al pasar.
 * Sigue siendo destino de arrastre de notas (dnd-kit).
 */
export function NotebookRow({
  notebook,
  count,
  active,
  activeNoteId,
  onOpen,
  onOpenNote,
  onRename,
  onDelete,
}: {
  notebook: Notebook
  count: number
  active: boolean
  activeNoteId: string | null
  onOpen: () => void
  onOpenNote: (note: Note) => void
  onRename: (name: string) => void
  onDelete: () => void
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `notebook-${notebook.id}`,
    data: { type: 'notebook', notebookId: notebook.id },
  })
  const [expanded, setExpanded] = useState(false)
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(notebook.name)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  useEffect(() => {
    if (!expanded) return
    getNotesByNotebook(notebook.id).then(setNotes).catch(() => setNotes([]))
  }, [expanded, notebook.id, count])

  const commitRename = () => {
    const next = name.trim()
    if (next && next !== notebook.name) onRename(next)
    else setName(notebook.name)
    setEditing(false)
  }

  return (
    <div ref={setNodeRef}>
      <div
        className={cn(
          'group relative flex items-center gap-1 pl-1 pr-2 py-1 rounded-control transition-colors duration-(--motion-fast)',
          isOver ? 'bg-accent/15 ring-1 ring-accent/40' : active ? 'bg-surface text-foreground' : 'text-muted hover:text-foreground hover:bg-foreground/[0.04]'
        )}
      >
        <button
          type="button"
          aria-label={expanded ? `Plegar ${notebook.name}` : `Desplegar ${notebook.name}`}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="p-1 rounded-item text-subtle hover:text-foreground cursor-pointer"
        >
          <ChevronRight size={12} className={cn('transition-transform duration-(--motion-base)', expanded && 'rotate-90')} />
        </button>
        {editing ? (
          <input
            ref={inputRef}
            value={name}
            aria-label="Nombre de la libreta"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename()
              if (e.key === 'Escape') { setName(notebook.name); setEditing(false) }
            }}
            onBlur={commitRename}
            className="flex-1 min-w-0 bg-transparent text-sm text-foreground outline-none"
          />
        ) : (
          <button type="button" onClick={onOpen} className="flex flex-1 min-w-0 items-center gap-2 cursor-pointer text-left">
            <BookOpen size={15} className="shrink-0" />
            <span className="text-sm truncate">{notebook.name}</span>
          </button>
        )}
        <span
          data-testid={`notebook-count-${notebook.id}`}
          className="text-[11px] tabular-nums text-subtle group-hover:hidden"
        >
          {count}
        </span>
        <span className="hidden group-hover:flex items-center gap-0.5">
          <button type="button" title="Renombrar libreta" onClick={() => setEditing(true)} className="p-1 rounded-item text-subtle hover:text-foreground cursor-pointer">
            <Pencil size={11} />
          </button>
          <button type="button" title="Eliminar libreta" onClick={onDelete} className="p-1 rounded-item text-subtle hover:text-danger cursor-pointer">
            <X size={12} />
          </button>
        </span>
      </div>
      <Collapse open={expanded}>
        <div className="pl-7 py-0.5 space-y-px">
          {notes === null ? null : notes.length === 0 ? (
            <p className="px-2 py-1 text-xs text-subtle">Sin notas</p>
          ) : (
            notes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onOpenNote(note)}
                className={cn(
                  'w-full flex items-center gap-2 px-2 py-1 rounded-control text-left text-[13px] cursor-pointer transition-colors duration-(--motion-fast)',
                  activeNoteId === note.id ? 'text-foreground bg-surface' : 'text-muted hover:text-foreground hover:bg-foreground/[0.04]'
                )}
              >
                <FileText size={13} className="shrink-0 text-subtle" />
                <span className="truncate">{note.title || 'Sin título'}</span>
              </button>
            ))
          )}
        </div>
      </Collapse>
    </div>
  )
}
