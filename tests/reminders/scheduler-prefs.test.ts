// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Simula estar dentro de la app de escritorio solo para la notificación nativa.
const sendNotification = vi.fn()
vi.mock('@tauri-apps/plugin-notification', () => ({
  isPermissionGranted: vi.fn(async () => true),
  requestPermission: vi.fn(async () => 'granted'),
  sendNotification: (o: unknown) => sendNotification(o),
}))
vi.mock('@/lib/db/driver', async (orig) => ({ ...(await orig<typeof import('@/lib/db/driver')>()), isTauri: () => true }))

import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { createTask } from '@/lib/db/tasks'
import { getNotifications } from '@/lib/db/notifications'
import { updateProfile } from '@/lib/db/settings'
import { checkReminders } from '@/lib/reminders/scheduler'

const now = new Date(2026, 11, 1, 10, 0)

beforeEach(async () => {
  await createTestDb()
  sendNotification.mockReset()
})
afterEach(() => setDbForTests(null))

describe('recordatorios según Ajustes', () => {
  it('sin el aviso de 7 días no se crea notificación para una tarea a 5 días', async () => {
    await updateProfile({ remind_7d: false })
    await createTask('Informe', { due_date: '2026-12-06' })
    await checkReminders(now)
    expect(await getNotifications()).toHaveLength(0)
  })

  it('sin notificación de Windows el aviso queda solo en la campana', async () => {
    await updateProfile({ native_notifications: false })
    await createTask('Pagar', { due_date: '2026-12-02' })
    await checkReminders(now)
    expect(await getNotifications()).toHaveLength(1)
    expect(sendNotification).not.toHaveBeenCalled()
  })

  it('por defecto también avisa con la notificación de Windows', async () => {
    await createTask('Pagar', { due_date: '2026-12-02' })
    await checkReminders(now)
    expect(sendNotification).toHaveBeenCalledTimes(1)
  })
})
