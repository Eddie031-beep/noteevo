import { isTauri } from '@/lib/db/driver'

/**
 * Ajustes > General > "Al cerrar la ventana": con `true` cerrar la oculta en la
 * bandeja (los recordatorios siguen llegando); con `false` sale de NoteEvo.
 * Fuera de la app de escritorio no hace nada.
 */
export async function setCloseToTray(enabled: boolean): Promise<void> {
  if (!isTauri()) return
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('set_close_to_tray', { enabled })
}
