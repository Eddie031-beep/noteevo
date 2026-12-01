import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'

/**
 * Formato de la copia de seguridad: un .zip con
 *   manifest.json  → { app: 'noteevo', schemaVersion, createdAt }
 *   noteevo.db     → instantánea de la base SQLite
 *   files/<ruta>   → imágenes, portadas y adjuntos
 */
export interface BackupManifest {
  app: 'noteevo'
  schemaVersion: number
  createdAt: string
}

export type ManifestCheck = { ok: true } | { ok: false; error: string }

const NOT_NOTEEVO = 'El archivo no es una copia de NoteEvo'
const TOO_NEW = 'Esta copia es de una versión más nueva de NoteEvo. Actualiza la app para restaurarla'

export function checkManifest(m: unknown, currentVersion: number): ManifestCheck {
  if (!m || typeof m !== 'object') return { ok: false, error: NOT_NOTEEVO }
  const { app, schemaVersion } = m as Partial<BackupManifest>
  if (app !== 'noteevo' || typeof schemaVersion !== 'number') return { ok: false, error: NOT_NOTEEVO }
  if (schemaVersion > currentVersion) return { ok: false, error: TOO_NEW }
  return { ok: true }
}

const SQLITE_HEADER = 'SQLite format 3\0'

/** Comprueba la cabecera de 16 bytes de un archivo de base SQLite. */
export function isSqliteDb(bytes: Uint8Array): boolean {
  if (bytes.length < SQLITE_HEADER.length) return false
  for (let i = 0; i < SQLITE_HEADER.length; i++) {
    if (bytes[i] !== SQLITE_HEADER.charCodeAt(i)) return false
  }
  return true
}

function assertSafe(path: string): void {
  const parts = path.split('/')
  if (!path || path.startsWith('/') || parts.some((p) => p === '' || p === '.' || p === '..' || p.includes('\\') || p.includes(':'))) {
    throw new Error('Ruta de archivo no válida')
  }
}

export function buildArchive(input: {
  db: Uint8Array
  files: Record<string, Uint8Array>
  schemaVersion: number
  createdAt: string
  omitManifest?: boolean
}): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  if (!input.omitManifest) {
    const manifest: BackupManifest = { app: 'noteevo', schemaVersion: input.schemaVersion, createdAt: input.createdAt }
    entries['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2))
    entries['noteevo.db'] = input.db
  }
  for (const [path, data] of Object.entries(input.files)) {
    assertSafe(path)
    entries[`files/${path}`] = data
  }
  return zipSync(entries, { level: 6 })
}

export function readArchive(zip: Uint8Array): {
  manifest: unknown
  db: Uint8Array | null
  files: Record<string, Uint8Array>
} {
  const entries = unzipSync(zip)
  let manifest: unknown = null
  const raw = entries['manifest.json']
  if (raw) {
    try {
      manifest = JSON.parse(strFromU8(raw))
    } catch {
      manifest = null
    }
  }
  const files: Record<string, Uint8Array> = {}
  for (const [name, data] of Object.entries(entries)) {
    if (!name.startsWith('files/') || name.endsWith('/')) continue
    const rel = name.slice('files/'.length)
    try {
      assertSafe(rel)
      files[rel] = data
    } catch {
      // se ignoran entradas que intentan salir de files/
    }
  }
  return { manifest, db: entries['noteevo.db'] ?? null, files }
}
