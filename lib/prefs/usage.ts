import type { Notebook, UserProfile } from '@/types'

/**
 * Libreta para la captura rápida: la "por defecto" de Ajustes si sigue
 * existiendo; si no, la última usada; si no, la primera.
 */
export function pickCaptureNotebook(
  notebooks: Notebook[],
  defaultId: string | null | undefined,
  lastId: string | null | undefined
): Notebook | null {
  return (
    notebooks.find((n) => n.id === defaultId) ??
    notebooks.find((n) => n.id === lastId) ??
    notebooks[0] ??
    null
  )
}

const DAYS_FROM_SUNDAY = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

/** Etiquetas de la semana del calendario según el primer día (0 domingo, 1 lunes). */
export function weekDayLabels(weekStartsOn: 0 | 1): string[] {
  return [...DAYS_FROM_SUNDAY.slice(weekStartsOn), ...DAYS_FROM_SUNDAY.slice(0, weekStartsOn)]
}

/** Ancho del cuerpo del editor. Nunca más de max-w-3xl (regla 12 de CLAUDE.md). */
export function editorWidthClass(focusMode: boolean, width: UserProfile['editor_width']): 'max-w-2xl' | 'max-w-3xl' {
  return focusMode || width === 'estrecho' ? 'max-w-2xl' : 'max-w-3xl'
}

const LAST_NOTE_KEY = 'noteevo-last-note'

/** Última nota abierta, para "Al abrir: Última nota". Solo en este equipo. */
export function rememberLastNote(id: string): void {
  try { localStorage.setItem(LAST_NOTE_KEY, id) } catch { /* sin almacenamiento */ }
}

export function lastNoteId(): string | null {
  try { return localStorage.getItem(LAST_NOTE_KEY) } catch { return null }
}
