'use client'

import { BookOpen, ChevronDown } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Notebook } from '@/types'

interface NotebookPickerProps {
  notebooks: Notebook[]
  selected: Notebook | null
  onSelect: (nb: Notebook) => void
  /** Abre el menú hacia arriba cuando el picker está al fondo de un panel. */
  dropUp?: boolean
}

/** Selector de libreta sobre DropdownMenu (teclado y Esc incluidos). */
export default function NotebookPicker({ notebooks, selected, onSelect, dropUp = false }: NotebookPickerProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-surface border border-border rounded-control text-sm transition-colors hover:border-accent/40 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <span className="flex items-center gap-2 min-w-0">
            <BookOpen size={14} className="text-muted shrink-0" />
            <span className={`truncate ${selected ? 'text-foreground' : 'text-subtle'}`}>
              {selected ? selected.name : 'Selecciona una libreta…'}
            </span>
          </span>
          <ChevronDown size={14} className="text-muted shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={dropUp ? 'top' : 'bottom'}
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) max-h-56 overflow-y-auto"
      >
        {notebooks.length === 0 ? (
          <p className="px-2.5 py-3 text-xs text-muted text-center">Sin libretas disponibles</p>
        ) : (
          <DropdownMenuRadioGroup
            value={selected?.id ?? ''}
            onValueChange={(id) => {
              const nb = notebooks.find((n) => n.id === id)
              if (nb) onSelect(nb)
            }}
          >
            {notebooks.map((nb) => (
              <DropdownMenuRadioItem key={nb.id} value={nb.id}>
                <BookOpen size={13} className="text-subtle" />
                <span className="truncate text-foreground">{nb.name}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
