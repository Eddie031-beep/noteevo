import { newId } from './rows'
import { fileExtension, type FileStore } from './files'

/**
 * FileStore de la app de escritorio: archivos en $APPDATA/files/<carpeta>/.
 * Se sirven con el protocolo `nefile` registrado en Rust (src-tauri/src/files.rs),
 * que WebView2 expone como http://nefile.localhost/<ruta>. La URL no depende de
 * la carpeta del usuario, así que sobrevive a una copia de seguridad restaurada
 * en otro equipo.
 */
const ORIGIN = 'http://nefile.localhost'

async function fs() {
  return import('@tauri-apps/plugin-fs')
}

export const tauriFileStore: FileStore = {
  async save(file, folder) {
    const { mkdir, writeFile, BaseDirectory } = await fs()
    const ext = fileExtension(file.name)
    const path = `${folder}/${newId()}${ext ? `.${ext}` : ''}`
    await mkdir(`files/${folder}`, { baseDir: BaseDirectory.AppData, recursive: true })
    await writeFile(`files/${path}`, new Uint8Array(await file.arrayBuffer()), {
      baseDir: BaseDirectory.AppData,
    })
    return { path, url: tauriFileStore.urlFor(path) }
  },
  urlFor(path) {
    return `${ORIGIN}/${path.split('/').map(encodeURIComponent).join('/')}`
  },
  async read(path) {
    const { readFile, BaseDirectory } = await fs()
    return readFile(`files/${path}`, { baseDir: BaseDirectory.AppData })
  },
  async remove(path) {
    const { remove, BaseDirectory } = await fs()
    try {
      await remove(`files/${path}`, { baseDir: BaseDirectory.AppData })
    } catch {
      // ya no existe: nada que borrar
    }
  },
}
