import type { UserProfile } from '@/types'

export type Accent = NonNullable<UserProfile['accent']>
export type UiSize = NonNullable<UserProfile['ui_size']>
export type MotionPref = NonNullable<UserProfile['motion']>

/**
 * Acentos ofrecidos en Ajustes. Los colores viven en globals.css: los del tema
 * bajo `data-accent` y la muestra de cada uno en `--swatch-<valor>`.
 */
export const ACCENTS: { value: Accent; label: string }[] = [
  { value: 'vino', label: 'Vino' },
  { value: 'azul', label: 'Azul' },
  { value: 'verde', label: 'Verde' },
  { value: 'ambar', label: 'Ámbar' },
  { value: 'grafito', label: 'Grafito' },
]

export const UI_SIZES: { value: UiSize; label: string }[] = [
  { value: 'compacto', label: 'Compacto' },
  { value: 'normal', label: 'Normal' },
  { value: 'amplio', label: 'Amplio' },
]

/**
 * Aplica las preferencias visuales globales como atributos de <html>; el CSS
 * (globals.css) hace el resto: color de acento, tamaño raíz y animaciones.
 */
export function applyPrefs(
  p: Partial<Pick<UserProfile, 'accent' | 'ui_size' | 'motion'>>,
  root: HTMLElement = document.documentElement
): void {
  root.dataset.accent = p.accent ?? 'vino'
  root.dataset.uiSize = p.ui_size ?? 'normal'
  root.dataset.motion = p.motion ?? 'normal'
}
