import { isSqliteDb } from './format'

/**
 * Orquestación de la restauración, separada de la E/S para poder probarla.
 * Orden: validar → respaldo automático → cerrar base → escribir TODO en
 * temporales → recién entonces reemplazar (swapIn). Si algo falla antes del
 * reemplazo, se limpian los temporales y lo actual queda intacto.
 */
export interface RestoreIO {
  /** Zip de lo que hay ahora (base + archivos). Falla si la base está dañada. */
  snapshotCurrent(): Promise<Uint8Array>
  /** Guarda el respaldo automático y devuelve su ruta. */
  writeAutoBackup(zip: Uint8Array): Promise<string>
  closeDb(): Promise<void>
  /** Escribe la base nueva como archivo temporal (noteevo.db.restoring). */
  writeTempDb(bytes: Uint8Array): Promise<void>
  /** Escribe un archivo de la copia en la carpeta temporal (files.new/). */
  writeTempFile(rel: string, bytes: Uint8Array): Promise<void>
  /** Reemplaza base y archivos por los temporales. */
  swapIn(): Promise<void>
  /** Borra los temporales (tras un fallo). */
  cleanupTemp(): Promise<void>
}

export interface RestoreResult {
  autoBackup: string | null
  cancelled?: boolean
}

const NOT_NOTEEVO = 'El archivo no es una copia de NoteEvo'

export async function performRestore(
  archive: { db: Uint8Array; files: Record<string, Uint8Array> },
  io: RestoreIO,
  confirmWithoutBackup: () => Promise<boolean>
): Promise<RestoreResult> {
  if (!isSqliteDb(archive.db)) throw new Error(NOT_NOTEEVO)

  let autoBackup: string | null = null
  let snapshot: Uint8Array | null = null
  try {
    snapshot = await io.snapshotCurrent()
  } catch {
    // La base actual no se puede leer (p. ej. dañada): restaurar es justo la salida.
    if (!(await confirmWithoutBackup())) return { autoBackup: null, cancelled: true }
  }
  if (snapshot) autoBackup = await io.writeAutoBackup(snapshot)

  await io.closeDb()
  try {
    await io.writeTempDb(archive.db)
    for (const [rel, data] of Object.entries(archive.files)) {
      await io.writeTempFile(rel, data)
    }
  } catch {
    await io.cleanupTemp().catch(() => {})
    const where = autoBackup ? ` Respaldo automático: ${autoBackup}` : ''
    throw new Error(`No se pudo restaurar la copia. Tus notas actuales no se modificaron.${where}`)
  }
  await io.swapIn()
  return { autoBackup }
}
