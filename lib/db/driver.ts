/**
 * Punto único de acceso a la base SQLite local.
 *
 * - En la app de escritorio (Tauri) usa el plugin SQL de Tauri.
 * - En el navegador (solo desarrollo / E2E) usa sql.js persistido en IndexedDB.
 * - En los tests se inyecta una base en memoria con setDbForTests().
 *
 * Toda consulta debe ser parametrizada (`?`); nunca concatenar texto del usuario.
 */
export interface SqlDriver {
  select<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
  execute(sql: string, params?: unknown[]): Promise<{ rowsAffected: number }>
  close(): Promise<void>
}

let current: Promise<SqlDriver> | null = null
let override: SqlDriver | null = null
let restoring = false

/** Mientras se restaura una copia nadie puede (re)abrir la base. */
export function setRestoring(value: boolean): void {
  restoring = value
}

export function isRestoring(): boolean {
  return restoring
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

async function open(): Promise<SqlDriver> {
  const { migrate } = await import('./schema')
  let db: SqlDriver
  if (isTauri()) {
    const { createTauriDriver } = await import('./tauri-driver')
    db = await createTauriDriver()
  } else {
    const { createSqlJsDriver } = await import('./sqljs-driver')
    db = await createSqlJsDriver({ persist: true })
  }
  await migrate(db)
  return db
}

/** Devuelve la base ya migrada (singleton). */
export function getDb(): Promise<SqlDriver> {
  if (restoring) return Promise.reject(new Error('Restaurando copia de seguridad…'))
  if (override) return Promise.resolve(override)
  if (!current) {
    current = open().catch((err) => {
      current = null
      throw err
    })
  }
  return current
}

/** Cierra la conexión activa (usado antes de restaurar una copia). */
export async function closeDb(): Promise<void> {
  if (!current) return
  const db = await current
  current = null
  await db.close()
}

export function setDbForTests(driver: SqlDriver | null): void {
  override = driver
}
