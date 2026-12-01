import { getDb, closeDb, isTauri, setRestoring } from '@/lib/db/driver'
import { SCHEMA_VERSION } from '@/lib/db/schema'
import { buildArchive, readArchive, checkManifest, isSqliteDb } from './format'
import { performRestore, type RestoreIO } from './restore'

/**
 * Exportar / restaurar la copia de seguridad (solo app de escritorio).
 * La base vive en $APPCONFIG/noteevo.db (plugin SQL de Tauri) y los archivos en
 * $APPDATA/files (en Windows ambas carpetas son %APPDATA%\com.noteevo.desktop).
 */
export const DESKTOP_ONLY = 'La copia de seguridad está disponible en la app de escritorio'
const RESTORE_CONFIRM =
  'Se reemplazarán todas tus notas actuales por las de la copia. Antes guardaremos un respaldo automático de lo que tienes ahora.'
const DB_FILE = 'noteevo.db'

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

async function collectFiles(): Promise<Record<string, Uint8Array>> {
  const { readDir, readFile, exists, BaseDirectory } = await import('@tauri-apps/plugin-fs')
  const out: Record<string, Uint8Array> = {}
  if (!(await exists('files', { baseDir: BaseDirectory.AppData }))) return out
  const walk = async (dir: string) => {
    for (const entry of await readDir(`files/${dir}`.replace(/\/$/, ''), { baseDir: BaseDirectory.AppData })) {
      const rel = dir ? `${dir}/${entry.name}` : entry.name
      if (entry.isDirectory) await walk(rel)
      else if (entry.isFile) out[rel] = await readFile(`files/${rel}`, { baseDir: BaseDirectory.AppData })
    }
  }
  await walk('')
  return out
}

/** Instantánea consistente de la base (VACUUM INTO) leída a memoria. */
async function snapshotDb(): Promise<Uint8Array> {
  const { tempDir, join } = await import('@tauri-apps/api/path')
  const { readFile, remove } = await import('@tauri-apps/plugin-fs')
  const path = await join(await tempDir(), `noteevo-snapshot-${Date.now()}.db`)
  const db = await getDb()
  await db.execute('VACUUM INTO ?', [path])
  try {
    return await readFile(path)
  } finally {
    await remove(path).catch(() => {})
  }
}

async function currentArchive(): Promise<Uint8Array> {
  return buildArchive({
    db: await snapshotDb(),
    files: await collectFiles(),
    schemaVersion: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
  })
}

/** Guarda la copia donde elija el usuario. Devuelve la ruta o null si cancela. */
export async function exportBackup(): Promise<string | null> {
  if (!isTauri()) throw new Error(DESKTOP_ONLY)
  const { save } = await import('@tauri-apps/plugin-dialog')
  const { writeFile } = await import('@tauri-apps/plugin-fs')
  const target = await save({
    title: 'Guardar copia de seguridad',
    defaultPath: `NoteEvo-respaldo-${today()}.zip`,
    filters: [{ name: 'Copia de NoteEvo', extensions: ['zip'] }],
  })
  if (!target) return null
  await writeFile(target, await currentArchive())
  return target
}

const DB_TEMP = `${DB_FILE}.restoring`
const FILES_NEW = 'files.new'
const FILES_OLD = 'files.old'
const NO_BACKUP_CONFIRM =
  'No se pudo leer tu base actual (puede estar dañada), así que no se guardará un respaldo automático. ¿Restaurar la copia de todos modos?'

async function tauriRestoreIO(): Promise<RestoreIO> {
  const fs = await import('@tauri-apps/plugin-fs')
  const { appDataDir, join } = await import('@tauri-apps/api/path')
  const { BaseDirectory } = fs
  const data = { baseDir: BaseDirectory.AppData }
  const config = { baseDir: BaseDirectory.AppConfig }
  return {
    snapshotCurrent: currentArchive,
    async writeAutoBackup(zip) {
      await fs.mkdir('backups', { ...data, recursive: true })
      const name = `antes-de-restaurar-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`
      await fs.writeFile(`backups/${name}`, zip, data)
      return join(await appDataDir(), 'backups', name)
    },
    async closeDb() {
      setRestoring(true)
      await closeDb()
    },
    async writeTempDb(bytes) {
      await fs.writeFile(DB_TEMP, bytes, config)
    },
    async writeTempFile(rel, bytes) {
      const dir = rel.split('/').slice(0, -1).join('/')
      await fs.mkdir(dir ? `${FILES_NEW}/${dir}` : FILES_NEW, { ...data, recursive: true })
      await fs.writeFile(`${FILES_NEW}/${rel}`, bytes, data)
    },
    async swapIn() {
      for (const suffix of ['-wal', '-shm']) {
        await fs.remove(`${DB_FILE}${suffix}`, config).catch(() => {})
      }
      await fs.rename(DB_TEMP, DB_FILE, { oldPathBaseDir: BaseDirectory.AppConfig, newPathBaseDir: BaseDirectory.AppConfig })
      const rename = (from: string, to: string) =>
        fs.rename(from, to, { oldPathBaseDir: BaseDirectory.AppData, newPathBaseDir: BaseDirectory.AppData })
      await fs.remove(FILES_OLD, { ...data, recursive: true }).catch(() => {})
      if (await fs.exists('files', data)) await rename('files', FILES_OLD)
      if (await fs.exists(FILES_NEW, data)) await rename(FILES_NEW, 'files')
      else await fs.mkdir('files', { ...data, recursive: true })
      await fs.remove(FILES_OLD, { ...data, recursive: true }).catch(() => {})
    },
    async cleanupTemp() {
      await fs.remove(DB_TEMP, config).catch(() => {})
      await fs.remove(FILES_NEW, { ...data, recursive: true }).catch(() => {})
    },
  }
}

/** Restaura una copia: valida, confirma, respalda lo actual, reemplaza de forma segura y reinicia. */
export async function restoreBackup(): Promise<void> {
  if (!isTauri()) throw new Error(DESKTOP_ONLY)
  const { open, ask } = await import('@tauri-apps/plugin-dialog')
  const { readFile } = await import('@tauri-apps/plugin-fs')
  const { relaunch } = await import('@tauri-apps/plugin-process')

  const source = await open({
    title: 'Restaurar copia de seguridad',
    multiple: false,
    filters: [{ name: 'Copia de NoteEvo', extensions: ['zip'] }],
  })
  if (!source || Array.isArray(source)) return

  let archive: ReturnType<typeof readArchive>
  try {
    archive = readArchive(await readFile(source))
  } catch {
    throw new Error('El archivo no es una copia de NoteEvo')
  }
  const check = checkManifest(archive.manifest, SCHEMA_VERSION)
  if (!check.ok) throw new Error(check.error)
  if (!archive.db || !isSqliteDb(archive.db)) throw new Error('El archivo no es una copia de NoteEvo')

  const confirmed = await ask(RESTORE_CONFIRM, { title: 'Restaurar copia', kind: 'warning', okLabel: 'Restaurar', cancelLabel: 'Cancelar' })
  if (!confirmed) return

  const io = await tauriRestoreIO()
  try {
    const result = await performRestore({ db: archive.db, files: archive.files }, io, () =>
      ask(NO_BACKUP_CONFIRM, { title: 'Restaurar copia', kind: 'warning', okLabel: 'Restaurar', cancelLabel: 'Cancelar' })
    )
    if (result.cancelled) return
  } catch (err) {
    setRestoring(false) // la base anterior sigue en su sitio: se puede volver a abrir
    throw err
  }
  // La app vuelve a abrir la base y aplica migraciones si la copia es antigua
  await relaunch()
}
