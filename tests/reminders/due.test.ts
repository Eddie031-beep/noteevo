import { describe, it, expect } from 'vitest'
import { dueReminders, reminderText } from '@/lib/reminders/due'
import type { Task } from '@/types'

const now = new Date(2026, 11, 1, 10, 0) // 1 dic 2026, 10:00 hora local

function task(overrides: Partial<Task>): Task {
  return {
    id: 't', user_id: 'local', note_id: null, title: 'T', description: null,
    due_date: null, start_time: null, end_time: null, reminder_at: null,
    priority: 'medium', is_flagged: false, is_completed: false, completed_at: null,
    created_at: '2026-11-01T00:00:00.000Z', reminder_7days_sent: false, reminder_1day_sent: false,
    ...overrides,
  }
}

describe('dueReminders con preferencias', () => {
  const tasks = () => [task({ id: 'a', due_date: '2026-12-08' }), task({ id: 'b', due_date: '2026-12-02' })]

  it('sin el aviso de 7 días solo queda el de 1 día', () => {
    expect(dueReminders(tasks(), now, { remind7d: false })).toEqual([{ taskId: 'b', kind: '1d', daysLeft: 1 }])
  })

  it('sin el aviso de 1 día solo queda el de 7 días', () => {
    expect(dueReminders(tasks(), now, { remind1d: false })).toEqual([{ taskId: 'a', kind: '7d', daysLeft: 7 }])
  })
})

describe('dueReminders', () => {
  it('avisa 7 días antes y 1 día antes', () => {
    const r = dueReminders([
      task({ id: 'a', due_date: '2026-12-08' }),
      task({ id: 'b', due_date: '2026-12-02' }),
    ], now)
    expect(r).toEqual([
      { taskId: 'a', kind: '7d', daysLeft: 7 },
      { taskId: 'b', kind: '1d', daysLeft: 1 },
    ])
  })

  it('no avisa completadas, vencidas, sin fecha ni más allá de 7 días', () => {
    expect(dueReminders([
      task({ id: 'c', due_date: '2026-12-02', is_completed: true }),
      task({ id: 'd', due_date: '2026-11-30' }),
      task({ id: 'e', due_date: null }),
      task({ id: 'f', due_date: '2026-12-09' }),
    ], now)).toEqual([])
  })

  it('no repite un aviso ya enviado', () => {
    expect(dueReminders([task({ due_date: '2026-12-02', reminder_1day_sent: true })], now)).toEqual([])
    expect(dueReminders([task({ due_date: '2026-12-05', reminder_7days_sent: true })], now)).toEqual([])
  })

  it('acepta due_date con hora (usa solo el día)', () => {
    expect(dueReminders([task({ due_date: '2026-12-01T23:00:00' })], now)).toEqual([
      { taskId: 't', kind: '1d', daysLeft: 0 },
    ])
  })
})

describe('reminderText', () => {
  it('describe cuánto falta', () => {
    expect(reminderText('Pagar', 0, '2026-12-01').body).toBe('Vence hoy (2026-12-01)')
    expect(reminderText('Pagar', 1, '2026-12-02').body).toBe('Vence mañana (2026-12-02)')
    expect(reminderText('Pagar', 5, '2026-12-06')).toEqual({
      title: 'Tarea próxima: Pagar',
      body: 'Vence en 5 días (2026-12-06)',
    })
  })
})
