/**
 * Guardados con espera (autoguardado con debounce) que deben completarse antes
 * de cerrar la app. El editor registra el suyo; cerrar los ejecuta todos.
 */
type PendingSave = () => Promise<void>

const pending = new Set<PendingSave>()

export function registerPendingSave(save: PendingSave): () => void {
  pending.add(save)
  return () => { pending.delete(save) }
}

/** Ejecuta todos los guardados pendientes; un fallo no impide los demás. */
export async function flushPendingSaves(): Promise<void> {
  await Promise.allSettled([...pending].map((save) => save()))
}
