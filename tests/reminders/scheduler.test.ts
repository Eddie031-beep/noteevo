// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests, isRestoring, setRestoring, getDb } from '@/lib/db/driver'
import { createTask } from '@/lib/db/tasks'
import { getNotifications } from '@/lib/db/notifications'
import { checkReminders } from '@/lib/reminders/scheduler'

beforeEach(async () => { await createTestDb() })
afterEach(() => { setDbForTests(null); setRestoring(false) })

describe('checkReminders', () => {
  it('dos revisiones simultáneas avisan una sola vez', async () => {
    const now = new Date(2026, 11, 1, 10, 0)
    await createTask('Pagar', { due_date: '2026-12-02' })
    await Promise.all([checkReminders(now), checkReminders(now)])
    expect(await getNotifications()).toHaveLength(1)
  })
})

describe('getDb durante una restauración', () => {
  it('rechaza abrir la base mientras se restaura', async () => {
    setRestoring(true)
    expect(isRestoring()).toBe(true)
    await expect(getDb()).rejects.toThrow('Restaurando copia de seguridad')
  })
})
