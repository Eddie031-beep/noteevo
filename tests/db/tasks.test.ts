// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { createNotebook } from '@/lib/db/notebooks'
import { createNote, permanentlyDeleteNote } from '@/lib/db/notes'
import {
  createTask, getTasks, getPendingTaskCount, toggleTaskComplete, updateTask,
  getTasksWithNotebook, deleteTask,
} from '@/lib/db/tasks'
import { saveVersion, getVersions, getVersionCount } from '@/lib/db/versions'
import { getTemplates, createTemplate, deleteTemplate } from '@/lib/db/templates'
import {
  createNotification, getNotifications, markAllRead,
} from '@/lib/db/notifications'

beforeEach(async () => { await createTestDb() })
afterEach(() => setDbForTests(null))

describe('tareas locales', () => {
  it('conserva las horas como reloj literal', async () => {
    await createTask('Reunión', {
      due_date: '2026-12-01',
      start_time: '2026-12-01T09:30:00',
      end_time: '2026-12-01T10:00:00',
    })
    const [t] = await getTasks()
    expect(t.due_date).toBe('2026-12-01')
    expect(t.start_time).toBe('2026-12-01T09:30:00')
    expect(t.end_time).toBe('2026-12-01T10:00:00')
    expect(t.is_completed).toBe(false)
    expect(t.priority).toBe('medium')
  })

  it('cuenta pendientes y marca completadas', async () => {
    const a = await createTask('A')
    await createTask('B')
    await toggleTaskComplete(a.id, true)
    expect(await getPendingTaskCount()).toBe(1)
    const done = (await getTasks()).find((t) => t.id === a.id)
    expect(done?.is_completed).toBe(true)
    expect(done?.completed_at).not.toBeNull()
  })

  it('updateTask cambia flags de recordatorio y deleteTask borra', async () => {
    const t = await createTask('A')
    await updateTask(t.id, { reminder_1day_sent: true, title: 'B' })
    const [r] = await getTasks()
    expect(r.reminder_1day_sent).toBe(true)
    expect(r.title).toBe('B')
    await deleteTask(t.id)
    expect(await getTasks()).toHaveLength(0)
  })

  it('getTasksWithNotebook trae nota y libreta; borrar la nota deja la tarea', async () => {
    const nb = await createNotebook('Trabajo')
    const n = await createNote(nb.id, 'Plan')
    await createTask('A', { note_id: n.id })
    const [t] = await getTasksWithNotebook()
    expect(t.notes?.title).toBe('Plan')
    expect(t.notes?.notebooks).toEqual({ id: nb.id, name: 'Trabajo' })
    await permanentlyDeleteNote(n.id)
    const [after] = await getTasks()
    expect(after.note_id).toBeNull()
  })
})

describe('versiones, plantillas y notificaciones', () => {
  it('numera versiones', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id)
    await saveVersion(n.id, 'v1', {}, 1)
    await saveVersion(n.id, 'v2', { type: 'doc' }, 2)
    expect(await getVersionCount(n.id)).toBe(2)
    const vs = await getVersions(n.id)
    expect(vs.map((v) => v.version_number)).toEqual([2, 1])
    expect(vs[0].content).toEqual({ type: 'doc' })
  })

  it('combina plantillas builtin con las propias', async () => {
    const before = (await getTemplates()).length
    const t = await createTemplate('Mía', { type: 'doc' }, { category: 'trabajo' })
    const all = await getTemplates()
    expect(all).toHaveLength(before + 1)
    expect(all.find((x) => x.id === t.id)?.is_builtin).toBe(false)
    await deleteTemplate(t.id)
    expect(await getTemplates()).toHaveLength(before)
  })

  it('crea notificaciones y marca todas como leídas', async () => {
    await createNotification({ type: 'task_reminder', title: 'T', body: null, data: { taskId: 'x' } })
    const [n] = await getNotifications()
    expect(n.is_read).toBe(false)
    expect(n.data).toEqual({ taskId: 'x' })
    await markAllRead()
    expect((await getNotifications())[0].is_read).toBe(true)
  })
})
