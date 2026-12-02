import { addDays, addWeeks, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from 'date-fns'
import { es } from 'date-fns/locale'

/** 'yyyy-MM-dd' del día LOCAL (nunca toISOString: de noche daría el día siguiente). */
export function localDateKey(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

/** Fecha local a partir de 'yyyy-MM-dd' (a mediodía, lejos de cambios de hora). */
export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export type QuickDateLabel = 'Hoy' | 'Mañana' | 'Próximo lunes'

export function quickDates(now: Date): { label: QuickDateLabel; value: string }[] {
  const nextMonday = startOfWeek(addWeeks(now, 1), { weekStartsOn: 1 })
  return [
    { label: 'Hoy', value: localDateKey(now) },
    { label: 'Mañana', value: localDateKey(addDays(now, 1)) },
    { label: 'Próximo lunes', value: localDateKey(nextMonday) },
  ]
}

export function dueChipLabel(value: string | null, now: Date): string {
  if (!value) return 'Sin fecha'
  if (value === localDateKey(now)) return 'Hoy'
  if (value === localDateKey(addDays(now, 1))) return 'Mañana'
  return format(fromDateKey(value), 'EEE d MMM', { locale: es }).replace(/\./g, '')
}

export const TIME_OPTIONS: string[] = Array.from({ length: 96 }, (_, i) => {
  const h = String(Math.floor(i / 4)).padStart(2, '0')
  const m = String((i % 4) * 15).padStart(2, '0')
  return `${h}:${m}`
})

export function timeChipLabel(start: string, end: string): string {
  if (!start) return 'Todo el día'
  return end ? `${start}–${end}` : start
}

/** Semanas completas (7 días) que cubren el mes de `month`. */
export function monthGrid(month: Date, weekStartsOn: 0 | 1): Date[][] {
  const first = startOfWeek(startOfMonth(month), { weekStartsOn })
  const last = endOfWeek(endOfMonth(month), { weekStartsOn })
  const weeks: Date[][] = []
  for (let d = first; d <= last; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
  }
  return weeks
}
