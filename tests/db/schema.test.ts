// @vitest-environment node
import { describe, it, expect, afterEach } from 'vitest'
import { createSqlJsDriver } from '@/lib/db/sqljs-driver'
import { migrate, SCHEMA_VERSION } from '@/lib/db/schema'
import { setDbForTests } from '@/lib/db/driver'

afterEach(() => setDbForTests(null))

describe('migrate', () => {
  it('llega a SCHEMA_VERSION y es idempotente', async () => {
    const db = await createSqlJsDriver({ persist: false })
    expect(await migrate(db)).toBe(SCHEMA_VERSION)
    expect(await migrate(db)).toBe(SCHEMA_VERSION)
    const [{ user_version }] = await db.select<{ user_version: number }>('PRAGMA user_version')
    expect(user_version).toBe(SCHEMA_VERSION)
  })

  it('crea las 11 tablas del modelo local', async () => {
    const db = await createSqlJsDriver({ persist: false })
    await migrate(db)
    const rows = await db.select<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    )
    const names = rows.map((r) => r.name)
    for (const t of [
      'notebooks', 'notes', 'tags', 'note_tags', 'tasks', 'attachments',
      'note_versions', 'templates', 'note_links', 'notifications', 'settings',
    ]) {
      expect(names).toContain(t)
    }
  })

  it('aplica ON DELETE CASCADE (foreign_keys activadas)', async () => {
    const db = await createSqlJsDriver({ persist: false })
    await migrate(db)
    const ts = '2026-01-01T00:00:00.000Z'
    await db.execute(
      'INSERT INTO notebooks (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
      ['nb1', 'Libreta', ts, ts]
    )
    await db.execute(
      'INSERT INTO notes (id, notebook_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      ['n1', 'nb1', 'Nota', '{}', ts, ts]
    )
    await db.execute('INSERT INTO tags (id, name, created_at) VALUES (?, ?, ?)', ['t1', 'x', ts])
    await db.execute('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)', ['n1', 't1'])
    await db.execute('DELETE FROM notes WHERE id = ?', ['n1'])
    const left = await db.select('SELECT * FROM note_tags')
    expect(left).toHaveLength(0)
  })
})
