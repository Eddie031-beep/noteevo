import { getFileStore } from './files'

const MAX_COVER_BYTES = 5 * 1024 * 1024 // 5MB

export async function uploadNoteImage(file: File): Promise<string> {
  const { url } = await getFileStore().save(file, 'images')
  return url
}

// noteId se conserva por compatibilidad de firma: cada portada nueva es un
// archivo nuevo, así que no hace falta cache-buster.
export async function uploadNoteCover(file: File, _noteId: string): Promise<string> {
  if (file.size > MAX_COVER_BYTES) {
    throw new Error('La imagen supera el tamaño máximo de 5MB')
  }
  const { url } = await getFileStore().save(file, 'covers')
  return url
}
