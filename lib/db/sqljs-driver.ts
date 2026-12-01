import initSqlJs, { type Database, type SqlValue } from 'sql.js'
import type { SqlDriver } from './driver'

/**
 * Driver sql.js (SQLite compilado a WebAssembly).
 * Se usa en desarrollo en el navegador, en E2E y en Vitest. NO es el driver
 * de la app instalada (ese es tauri-driver.ts).
 */

const IDB_NAME = 'noteevo-dev'
const IDB_STORE = 'db'
const IDB_KEY = 'main'
const SAVE_DEBOUNCE_MS = 500

function toSqlValue(v: unknown): SqlValue {
  if (v === undefined || v === null) return null
  if (typeof v === 'boolean') return v ? 1 : 0
  if (typeof v === 'number' || typeof v === 'string') return v
  if (v instanceof Uint8Array) return v
  return JSON.stringify(v)
}

function idbOpen(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbLoad(): Promise<Uint8Array | null> {
  const idb = await idbOpen()
  return new Promise((resolve, reject) => {
    const req = idb.transaction(IDB_STORE).objectStore(IDB_STORE).get(IDB_KEY)
    req.onsuccess = () => resolve((req.result as Uint8Array | undefined) ?? null)
    req.onerror = () => reject(req.error)
  })
}

async function idbSave(data: Uint8Array): Promise<void> {
  const idb = await idbOpen()
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, 'readwrite')
    tx.objectStore(IDB_STORE).put(data, IDB_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

export async function createSqlJsDriver(opts: { persist: boolean }): Promise<SqlDriver> {
  // En el navegador el .wasm se sirve desde /public (scripts/copy-sqljs-wasm.mjs);
  // en Node (Vitest) sql.js lo encuentra solo en node_modules.
  const isNode = typeof process !== 'undefined' && !!process.versions?.node
  const SQL = await initSqlJs(isNode ? undefined : { locateFile: (file: string) => `/${file}` })

  const saved = opts.persist ? await idbLoad() : null
  const db: Database = saved ? new SQL.Database(saved) : new SQL.Database()
  db.run('PRAGMA foreign_keys = ON')

  let saveTimer: ReturnType<typeof setTimeout> | null = null
  const scheduleSave = () => {
    if (!opts.persist) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      saveTimer = null
      void idbSave(db.export())
    }, SAVE_DEBOUNCE_MS)
  }

  return {
    async select<T>(sql: string, params: unknown[] = []) {
      const stmt = db.prepare(sql)
      try {
        stmt.bind(params.map(toSqlValue))
        const rows: T[] = []
        while (stmt.step()) rows.push(stmt.getAsObject() as T)
        return rows
      } finally {
        stmt.free()
      }
    },
    async execute(sql: string, params: unknown[] = []) {
      db.run(sql, params.map(toSqlValue))
      const rowsAffected = db.getRowsModified()
      scheduleSave()
      return { rowsAffected }
    },
    async close() {
      if (saveTimer) {
        clearTimeout(saveTimer)
        saveTimer = null
        if (opts.persist) await idbSave(db.export())
      }
      db.close()
    },
  }
}
