'use client'

import { useState } from 'react'
import { Check, Signal } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'
import type { Task } from '@/types'
import PropertyChip from './PropertyChip'

type Priority = Task['priority']

export const PRIORITY_META: Record<Priority, { label: string; dot: string; text: string }> = {
  low: { label: 'Baja', dot: 'bg-priority-low', text: 'text-priority-low' },
  medium: { label: 'Media', dot: 'bg-priority-medium', text: 'text-priority-medium' },
  high: { label: 'Alta', dot: 'bg-priority-high', text: 'text-priority-high' },
}

const ORDER: Priority[] = ['high', 'medium', 'low']

interface Props {
  value: Priority
  onChange: (value: Priority) => void
}

/** Chip "Prioridad" con los tres niveles en los colores de la paleta. */
export default function PriorityPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const meta = PRIORITY_META[value]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <PropertyChip icon={Signal} name="Prioridad" label={meta.label} active iconClassName={meta.text} />
      </PopoverTrigger>
      <PopoverContent className="w-44 p-1" aria-label="Elegir prioridad">
        {ORDER.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={p === value}
            onClick={() => { onChange(p); setOpen(false) }}
            className={cn(
              'w-full flex items-center gap-2 rounded-item px-2.5 py-1.5 text-sm text-left transition cursor-pointer hover:bg-foreground/5',
              p === value ? 'text-foreground' : 'text-muted hover:text-foreground'
            )}
          >
            <span className={cn('w-2 h-2 rounded-full shrink-0', PRIORITY_META[p].dot)} aria-hidden="true" />
            <span className="flex-1">{PRIORITY_META[p].label}</span>
            {p === value && <Check size={13} className="text-accent" aria-hidden="true" />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
