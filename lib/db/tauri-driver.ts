import type { SqlDriver } from './driver'

/** Driver de producción: plugin SQL de Tauri sobre $APPDATA/noteevo.db. */
export async function createTauriDriver(): Promise<SqlDriver> {
  const { default: Database } = await import('@tauri-apps/plugin-sql')
  const db = await Database.load('sqlite:noteevo.db')
  await db.execute('PRAGMA foreign_keys = ON')
  return {
    async select<T>(sql: string, params: unknown[] = []) {
      return db.select<T[]>(sql, params)
    },
    async execute(sql: string, params: unknown[] = []) {
      const r = await db.execute(sql, params)
      return { rowsAffected: r.rowsAffected }
    },
    async close() {
      await db.close()
    },
  }
}
