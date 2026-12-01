import { browserFileStore } from './files-browser'
import { tauriFileStore } from './files-tauri'
import { isTauri } from './driver'

/**
 * Almacén de archivos locales (imágenes de notas, portadas y adjuntos).
 * `path` es relativo (p. ej. `images/<uuid>.png`) y es lo que se guarda en la
 * base; `url` es lo que se puede usar en un <img src> o enlace.
 */
export type FileFolder = 'images' | 'covers' | 'attachments'

export interface FileStore {
  save(file: File, folder: FileFolder): Promise<{ path: string; url: string }>
  urlFor(path: string): string
  remove(path: string): Promise<void>
  /** Bytes del archivo (para descargarlo sin navegar la ventana). */
  read(path: string): Promise<Uint8Array>
}

let override: FileStore | null = null

export function getFileStore(): FileStore {
  if (override) return override
  return isTauri() ? tauriFileStore : browserFileStore
}

export function setFileStoreForTests(fs: FileStore | null): void {
  override = fs
}

export function fileExtension(name: string): string {
  const ext = name.includes('.') ? name.split('.').pop() ?? '' : ''
  return ext.replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 10)
}
