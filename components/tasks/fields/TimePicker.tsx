'use client'

import { useState } from 'react'
import { Clock } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TIME_OPTIONS, timeChipLabel } from '@/lib/tasks/when'
import PropertyChip from './PropertyChip'

interface Props {
  /** 'HH:mm' o '' (todo el día). */
  start: string
  end: string
  onChange: (start: string, end: string) => void
}

export const TIME_RANGE_ERROR = 'La hora de fin debe ser posterior a la de inicio'

/** Fin propuesto: una hora después de `t` (máx. 23:45); '' si no cabe ninguno posterior. */
function oneHourAfter(t: string): string {
  const i = TIME_OPTIONS.indexOf(t)
  if (i === -1 || i === TIME_OPTIONS.length - 1) return ''
  return TIME_OPTIONS[Math.min(i + 4, TIME_OPTIONS.length - 1)]
}

const SELECT =
  'w-full bg-surface border border-border rounded-control px-2.5 py-1.5 text-sm text-foreground tabular-nums outline-none focus:border-accent/60 cursor-pointer'

/** Chip "Hora": Inicio y Fin en 24 h cada 15 min. */
export default function TimePicker({ start, end, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const invalid = !!start && !!end && end <= start

  const changeStart = (s: string) => {
    if (!s) return onChange('', '')
    onChange(s, !end || end <= s ? oneHourAfter(s) : end)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <PropertyChip
          icon={Clock}
          name="Hora"
          label={timeChipLabel(start, end)}
          active={!!start}
          iconClassName={invalid ? 'text-danger' : undefined}
        />
      </PopoverTrigger>
      <PopoverContent className="w-60 p-3" aria-label="Elegir hora">
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-xs text-subtle">
            Inicio
            <select value={start} onChange={(e) => changeStart(e.target.value)} className={SELECT}>
              <option value="">—</option>
              {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-subtle">
            Fin
            <select
              value={end}
              disabled={!start}
              onChange={(e) => onChange(start, e.target.value)}
              className={`${SELECT} disabled:opacity-40`}
            >
              <option value="">—</option>
              {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
        </div>
        {invalid && <p role="alert" className="mt-2 text-xs text-danger">{TIME_RANGE_ERROR}</p>}
        {start && (
          <button
            type="button"
            onClick={() => { onChange('', ''); setOpen(false) }}
            className="mt-2 w-full rounded-item px-2.5 py-1.5 text-sm text-left text-muted hover:text-danger hover:bg-foreground/5 transition cursor-pointer"
          >
            Quitar hora
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
