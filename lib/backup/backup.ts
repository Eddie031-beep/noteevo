import { getDb, closeDb, isTauri } from '@/lib/db/driver'
import { SCHEMA_VERSION } from '@/lib/db/schema'
import { buildArchive, readArchive, checkManifest } from './format'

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

/** Restaura una copia: valida, confirma, respalda lo actual, reemplaza y reinicia. */
export async function restoreBackup(): Promise<void> {
  if (!isTauri()) throw new Error(DESKTOP_ONLY)
  const { open, ask } = await import('@tauri-apps/plugin-dialog')
  const fs = await import('@tauri-apps/plugin-fs')
  const { relaunch } = await import('@tauri-apps/plugin-process')
  const { BaseDirectory } = fs

  const source = await open({
    title: 'Restaurar copia de seguridad',
    multiple: false,
    filters: [{ name: 'Copia de NoteEvo', extensions: ['zip'] }],
  })
  if (!source || Array.isArray(source)) return

  let archive: ReturnType<typeof readArchive>
  try {
    archive = readArchive(await fs.readFile(source))
  } catch {
    throw new Error('El archivo no es una copia de NoteEvo')
  }
  const check = checkManifest(archive.manifest, SCHEMA_VERSION)
  if (!check.ok) throw new Error(check.error)
  if (!archive.db || archive.db.length === 0) throw new Error('El archivo no es una copia de NoteEvo')

  const confirmed = await ask(RESTORE_CONFIRM, { title: 'Restaurar copia', kind: 'warning', okLabel: 'Restaurar', cancelLabel: 'Cancelar' })
  if (!confirmed) return

  // 1. Respaldo automático de lo actual
  await fs.mkdir('backups', { baseDir: BaseDirectory.AppData, recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  await fs.writeFile(`backups/antes-de-restaurar-${stamp}.zip`, await currentArchive(), { baseDir: BaseDirectory.AppData })

  // 2. Reemplazar base (cerrando la conexión y quitando el WAL) y archivos
  await closeDb()
  for (const suffix of ['-wal', '-shm']) {
    await fs.remove(`${DB_FILE}${suffix}`, { baseDir: BaseDirectory.AppConfig }).catch(() => {})
  }
  await fs.writeFile(DB_FILE, archive.db, { baseDir: BaseDirectory.AppConfig })
  await fs.remove('files', { baseDir: BaseDirectory.AppData, recursive: true }).catch(() => {})
  for (const [rel, data] of Object.entries(archive.files)) {
    const dir = rel.split('/').slice(0, -1).join('/')
    await fs.mkdir(`files/${dir}`, { baseDir: BaseDirectory.AppData, recursive: true })
    await fs.writeFile(`files/${rel}`, data, { baseDir: BaseDirectory.AppData })
  }

  // 3. Reiniciar: la app vuelve a abrir la base y aplica migraciones si la copia es antigua
  await relaunch()
}
