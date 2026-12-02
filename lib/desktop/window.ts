import { isTauri } from '@/lib/db/driver'
import { flushPendingSaves } from './pending-saves'

/** Evento que Rust emite cuando se cierra la ventana con "Salir" elegido. */
const CLOSE_EVENT = 'noteevo://close-requested'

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

/** Guarda lo pendiente (p. ej. lo último escrito) y luego cierra la app. */
export async function handleCloseRequested(): Promise<void> {
  await flushPendingSaves()
  const { invoke } = await import('@tauri-apps/api/core')
  await invoke('exit_app')
}

/** Escucha el cierre de la ventana. Devuelve la función para dejar de escuchar. */
export async function listenCloseRequested(): Promise<() => void> {
  if (!isTauri()) return () => {}
  const { listen } = await import('@tauri-apps/api/event')
  return listen(CLOSE_EVENT, () => { void handleCloseRequested() })
}
