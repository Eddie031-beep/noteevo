'use client'

import { useState } from 'react'
import { Check, FileText, Search } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'
import type { NoteWithNotebook } from '@/lib/db/notes'
import PropertyChip from './PropertyChip'

interface Props {
  notes: NoteWithNotebook[]
  value: string | null
  onChange: (value: string | null) => void
}

/** Chip "Nota": vincula la tarea a una nota. Esc cierra solo este panel. */
export default function NotePicker({ notes, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const selected = notes.find((n) => n.id === value) ?? null
  const q = query.trim().toLowerCase()
  const filtered = q ? notes.filter((n) => (n.title || 'Sin título').toLowerCase().includes(q)) : notes

  const pick = (id: string | null) => {
    onChange(id)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery('') }}>
      <PopoverTrigger asChild>
        <PropertyChip
          icon={FileText}
          name="Nota"
          label={selected ? selected.title || 'Sin título' : 'Sin nota'}
          active={!!selected}
        />
      </PopoverTrigger>
      <PopoverContent className="w-72 p-1" aria-label="Vincular a una nota">
        <div className="flex items-center gap-2 px-2.5 py-2 border-b border-border">
          <Search size={13} className="text-muted shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            placeholder="Buscar nota…"
            aria-label="Buscar nota"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-subtle"
          />
        </div>
        <div className="max-h-56 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <p className="px-2.5 py-3 text-xs text-subtle text-center">
              {notes.length === 0 ? 'Todavía no tienes notas' : 'Ninguna nota coincide'}
            </p>
          ) : (
            filtered.slice(0, 50).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => pick(n.id)}
                className={cn(
                  'w-full flex items-center gap-2 rounded-item px-2.5 py-1.5 text-sm text-left transition cursor-pointer hover:bg-foreground/5',
                  n.id === value ? 'text-foreground' : 'text-muted hover:text-foreground'
                )}
              >
                <span className="flex-1 min-w-0 truncate">{n.title || 'Sin título'}</span>
                {n.notebooks?.name && (
                  <span className="shrink-0 max-w-[6rem] truncate text-[11px] text-subtle">{n.notebooks.name}</span>
                )}
                {n.id === value && <Check size={13} className="text-accent shrink-0" aria-hidden="true" />}
              </button>
            ))
          )}
        </div>
        {selected && (
          <button
            type="button"
            onClick={() => pick(null)}
            className="w-full border-t border-border rounded-item px-2.5 py-1.5 text-sm text-left text-muted hover:text-danger hover:bg-foreground/5 transition cursor-pointer"
          >
            Quitar vínculo
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
