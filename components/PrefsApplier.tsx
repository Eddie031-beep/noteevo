'use client'

import { useEffect } from 'react'
import { useProfileStore } from '@/store/profileStore'
import { applyPrefs } from '@/lib/prefs/apply'
import { listenCloseRequested, setCloseToTray } from '@/lib/desktop/window'

export const PREFS_STORAGE_KEY = 'noteevo-prefs'

/**
 * Aplica las preferencias visuales del perfil (acento, tamaño, animaciones) y
 * las guarda en localStorage para que el script de app/layout.tsx las ponga
 * antes de pintar en el próximo arranque (sin destello del acento por defecto).
 */
export default function PrefsApplier() {
  const profile = useProfileStore((s) => s.profile)
  const accent = profile?.accent
  const uiSize = profile?.ui_size
  const motion = profile?.motion

  useEffect(() => {
    if (!profile) return
    const prefs = { accent: accent ?? 'vino', ui_size: uiSize ?? 'normal', motion: motion ?? 'normal' } as const
    applyPrefs(prefs)
    try { localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs)) } catch { /* sin almacenamiento */ }
  }, [profile, accent, uiSize, motion])

  // "Salir": Rust avisa antes de cerrar para guardar lo pendiente y luego sale.
  useEffect(() => {
    let stop: (() => void) | undefined
    let cancelled = false
    listenCloseRequested().then((unlisten) => {
      if (cancelled) unlisten()
      else stop = unlisten
    }).catch(() => {})
    return () => { cancelled = true; stop?.() }
  }, [])

  // Cerrar la ventana: bandeja o salir (lo aplica Rust; por defecto, bandeja).
  const closeToTray = profile ? (profile.close_to_tray ?? true) : null
  useEffect(() => {
    if (closeToTray === null) return
    setCloseToTray(closeToTray).catch(() => { /* la ventana conserva su valor */ })
  }, [closeToTray])

  return null
}
