'use client'

import { useState } from 'react'
import { addMonths, format, isSameMonth } from 'date-fns'
import { es } from 'date-fns/locale'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'
import { weekDayLabels } from '@/lib/prefs/usage'
import { dueChipLabel, fromDateKey, localDateKey, monthGrid, quickDates } from '@/lib/tasks/when'
import PropertyChip from './PropertyChip'

interface Props {
  /** 'yyyy-MM-dd' o '' (sin fecha). */
  value: string
  onChange: (value: string) => void
  weekStartsOn?: 0 | 1
  /** Solo para pruebas; por defecto, ahora. */
  now?: Date
}

/** Chip "Fecha" con atajos, calendario en español y "Quitar fecha". */
export default function DuePicker({ value, onChange, weekStartsOn = 1, now }: Props) {
  const today = now ?? new Date()
  const todayKey = localDateKey(today)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => (value ? fromDateKey(value) : today))

  const pick = (key: string) => {
    onChange(key)
    setOpen(false)
  }

  const onOpenChange = (next: boolean) => {
    if (next) setMonth(value ? fromDateKey(value) : today)
    setOpen(next)
  }

  const canGoBack = !isSameMonth(month, today) && month > today

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <PropertyChip icon={Calendar} name="Fecha" label={dueChipLabel(value, today)} active={!!value} />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" aria-label="Elegir fecha" collisionPadding={8}>
        <div className="grid grid-cols-3 gap-1 pb-2 mb-2 border-b border-border">
          {quickDates(today).map((q) => (
            <button
              key={q.label}
              type="button"
              aria-label={q.label}
              title={format(fromDateKey(q.value), "EEEE d 'de' MMMM", { locale: es })}
              onClick={() => pick(q.value)}
              className={cn(
                'flex flex-col items-center rounded-item px-1 py-1.5 text-xs transition cursor-pointer hover:bg-foreground/5',
                value === q.value ? 'text-accent bg-accent/10' : 'text-foreground'
              )}
            >
              <span className="truncate max-w-full">{q.label === 'Próximo lunes' ? 'Lunes' : q.label}</span>
              <span aria-hidden="true" className="text-[11px] text-subtle">
                {format(fromDateKey(q.value), 'EEE d', { locale: es }).replace(/\./g, '')}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between px-1 mb-1">
          <button
            type="button"
            aria-label="Mes anterior"
            disabled={!canGoBack}
            onClick={() => setMonth((m) => addMonths(m, -1))}
            className="p-1 rounded-item text-muted hover:text-foreground hover:bg-foreground/5 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="text-xs font-medium text-foreground capitalize" aria-live="polite">
            {format(month, 'MMMM yyyy', { locale: es })}
          </span>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            className="p-1 rounded-item text-muted hover:text-foreground hover:bg-foreground/5 cursor-pointer"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        <table className="w-full border-collapse" role="grid">
          <thead>
            <tr>
              {weekDayLabels(weekStartsOn).map((d, i) => (
                <th key={i} role="columnheader" className="h-6 text-[11px] font-medium text-subtle">
                  {d.charAt(0)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(month, weekStartsOn).map((week, wi) => (
              <tr key={wi}>
                {week.map((day) => {
                  const key = localDateKey(day)
                  const selected = key === value
                  const isToday = key === todayKey
                  return (
                    <td key={key} className="p-0.5 text-center">
                      <button
                        type="button"
                        aria-label={format(day, "EEEE d 'de' MMMM", { locale: es })}
                        aria-pressed={selected}
                        disabled={key < todayKey}
                        onClick={() => pick(key)}
                        className={cn(
                          'w-7 h-7 rounded-item text-xs tabular-nums transition cursor-pointer',
                          'disabled:opacity-30 disabled:pointer-events-none',
                          selected
                            ? 'bg-accent text-white'
                            : isToday
                              ? 'text-accent font-semibold hover:bg-foreground/5'
                              : isSameMonth(day, month)
                                ? 'text-foreground hover:bg-foreground/5'
                                : 'text-subtle hover:bg-foreground/5'
                        )}
                      >
                        {day.getDate()}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>

        {value && (
          <button
            type="button"
            onClick={() => pick('')}
            className="mt-2 w-full rounded-item px-2.5 py-1.5 text-sm text-left text-muted hover:text-danger hover:bg-foreground/5 transition cursor-pointer"
          >
            Quitar fecha
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}
