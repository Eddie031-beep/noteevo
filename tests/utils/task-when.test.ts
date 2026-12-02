// @vitest-environment node
import { describe, it, expect } from 'vitest'
import {
  localDateKey, quickDates, dueChipLabel, TIME_OPTIONS, timeChipLabel, monthGrid,
} from '@/lib/tasks/when'

// Noche: en UTC-5 esto ya es "mañana" en UTC; "hoy" debe seguir siendo el 2.
const now = new Date(2026, 11, 2, 23, 30)

describe('fechas y horas de tareas (hora local)', () => {
  it('localDateKey usa el día local', () => {
    expect(localDateKey(now)).toBe('2026-12-02')
  })

  it('atajos Hoy, Mañana y Próximo lunes', () => {
    expect(quickDates(now)).toEqual([
      { label: 'Hoy', value: '2026-12-02' },
      { label: 'Mañana', value: '2026-12-03' },
      { label: 'Próximo lunes', value: '2026-12-07' },
    ])
  })

  it('próximo lunes un lunes es el de la semana siguiente', () => {
    const monday = new Date(2026, 11, 7, 9, 0)
    expect(quickDates(monday)[2].value).toBe('2026-12-14')
  })

  it('texto del chip de fecha', () => {
    expect(dueChipLabel('', now)).toBe('Sin fecha')
    expect(dueChipLabel('2026-12-02', now)).toBe('Hoy')
    expect(dueChipLabel('2026-12-03', now)).toBe('Mañana')
    expect(dueChipLabel('2026-12-09', now)).toBe('mié 9 dic')
  })

  it('opciones de hora cada 15 minutos', () => {
    expect(TIME_OPTIONS).toHaveLength(96)
    expect(TIME_OPTIONS[0]).toBe('00:00')
    expect(TIME_OPTIONS[37]).toBe('09:15')
    expect(TIME_OPTIONS[95]).toBe('23:45')
  })

  it('texto del chip de hora', () => {
    expect(timeChipLabel('', '')).toBe('Todo el día')
    expect(timeChipLabel('09:00', '')).toBe('09:00')
    expect(timeChipLabel('09:00', '10:30')).toBe('09:00–10:30')
  })

  it('rejilla del mes respeta el inicio de semana', () => {
    const lunes = monthGrid(new Date(2026, 11, 1), 1)
    expect(localDateKey(lunes[0][0])).toBe('2026-11-30')
    expect(lunes.every((w) => w.length === 7)).toBe(true)
    const domingo = monthGrid(new Date(2026, 11, 1), 0)
    expect(localDateKey(domingo[0][0])).toBe('2026-11-29')
    const last = lunes[lunes.length - 1]
    expect(localDateKey(last[6]) >= '2026-12-31').toBe(true)
  })
})
