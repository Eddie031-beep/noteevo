import { isTauri } from '@/lib/db/driver'

/**
 * Guarda bytes como archivo elegido por el usuario. En la app de escritorio usa
 * el diálogo "Guardar como" (un <a download> hacia nefile:// navegaría la
 * ventana fuera de la app). En el navegador (dev) descarga con un blob.
 * Devuelve la ruta elegida, o null si se cancela.
 */
export async function saveBytesAs(fileName: string, bytes: Uint8Array): Promise<string | null> {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog')
    const { writeFile } = await import('@tauri-apps/plugin-fs')
    const target = await save({ title: 'Guardar archivo', defaultPath: fileName })
    if (!target) return null
    await writeFile(target, bytes)
    return target
  }
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)]))
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return fileName
}
