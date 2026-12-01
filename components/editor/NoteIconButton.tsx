'use client'

import { useState } from 'react'
import { Shapes, X } from 'lucide-react'
import { updateNoteEmoji } from '@/lib/db/notes'
import { useNoteStore } from '@/store/noteStore'
import { NOTE_ICONS, parseNoteIcon, toNoteIconValue } from '@/lib/note-icons'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'

/**
 * Icono de la nota (Phase 20: iconos de línea, sin emojis). Se guarda en la
 * columna `emoji` como "lucide:<clave>"; los emojis antiguos cuentan como "sin icono".
 */
export default function NoteIconButton({
  noteId,
  value,
  editable,
}: {
  noteId: string
  value: string | null | undefined
  editable: boolean
}) {
  const [open, setOpen] = useState(false)
  const { updateNote } = useNoteStore()
  const current = parseNoteIcon(value)

  const apply = async (next: string | null) => {
    setOpen(false)
    const prev = value ?? null
    updateNote(noteId, { emoji: next }) // optimista
    try {
      await updateNoteEmoji(noteId, next)
    } catch {
      updateNote(noteId, { emoji: prev }) // rollback
    }
  }

  if (!editable) {
    return current ? <current.Icon size={30} className="mb-2 text-muted" aria-label={current.label} /> : null
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="mb-2">
        <PopoverTrigger asChild>
          {current ? (
            <button
              type="button"
              title="Cambiar icono"
              aria-label={`Icono: ${current.label}. Cambiar icono`}
              className="p-1 -mx-1 rounded-control text-muted hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
            >
              <current.Icon size={30} />
            </button>
          ) : (
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs text-muted hover:text-foreground opacity-0 group-hover/head:opacity-100 focus-visible:opacity-100 transition px-2 py-1 -mx-2 rounded-item hover:bg-foreground/5 cursor-pointer"
            >
              <Shapes size={14} /> Añadir icono
            </button>
          )}
        </PopoverTrigger>
      </div>
      <PopoverContent className="w-[296px]">
        <div className="grid grid-cols-8 gap-0.5">
          {NOTE_ICONS.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              title={label}
              aria-label={label}
              onClick={() => apply(toNoteIconValue(key))}
              className={cn(
                'h-8 w-8 flex items-center justify-center rounded-item text-muted hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                current?.key === key && 'text-accent bg-accent/10'
              )}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
        {current && (
          <>
            <div className="my-1 h-px bg-border" />
            <button
              type="button"
              onClick={() => apply(null)}
              className="w-full flex items-center gap-2 px-2 py-1.5 rounded-item text-xs text-muted hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
            >
              <X size={12} /> Quitar icono
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
