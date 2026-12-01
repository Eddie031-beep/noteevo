import { getDb } from './driver'
import { newId } from './rows'
import type { FileStore } from './files'

/**
 * FileStore del modo navegador (solo desarrollo / E2E): guarda el archivo como
 * data URL en la tabla `blobs`. La app instalada usa files-tauri.ts.
 * `urlFor` es síncrono, así que se mantiene una caché en memoria que se carga
 * al primer uso; antes de eso puede devolver '' (limitación aceptada en dev).
 */
const cache = new Map<string, string>()
let loading: Promise<void> | null = null

function ensureCache(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      const db = await getDb()
      const rows = await db.select<{ path: string; data: string }>('SELECT path, data FROM blobs')
      for (const r of rows) cache.set(r.path, r.data)
    })().catch(() => {
      loading = null
    })
  }
  return loading
}

function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export const browserFileStore: FileStore = {
  async save(file, folder) {
    const { fileExtension } = await import('./files')
    const ext = fileExtension(file.name)
    const path = `${folder}/${newId()}${ext ? `.${ext}` : ''}`
    const data = await toDataUrl(file)
    const db = await getDb()
    await db.execute('INSERT INTO blobs (path, mime, data) VALUES (?, ?, ?)', [path, file.type || null, data])
    cache.set(path, data)
    return { path, url: data }
  },
  urlFor(path) {
    void ensureCache()
    return cache.get(path) ?? ''
  },
  async read(path) {
    const db = await getDb()
    const [row] = await db.select<{ data: string }>('SELECT data FROM blobs WHERE path = ?', [path])
    if (!row) throw new Error('No se encontró el archivo')
    const base64 = row.data.slice(row.data.indexOf(',') + 1)
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  },
  async remove(path) {
    const db = await getDb()
    await db.execute('DELETE FROM blobs WHERE path = ?', [path])
    cache.delete(path)
  },
}
