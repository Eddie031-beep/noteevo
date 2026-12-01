/** Helpers para convertir filas SQLite (0/1, JSON en texto) a los tipos de la app. */

export const LOCAL_USER_ID = 'local'

export function bool(v: unknown): boolean {
  return v === 1 || v === true || v === '1'
}

export function json<T>(v: unknown, fallback: T): T {
  if (typeof v !== 'string' || v.length === 0) return fallback
  try {
    return JSON.parse(v) as T
  } catch {
    return fallback
  }
}

export function now(): string {
  return new Date().toISOString()
}

export function newId(): string {
  return crypto.randomUUID()
}
