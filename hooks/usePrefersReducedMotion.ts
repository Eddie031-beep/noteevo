'use client'

import { useSyncExternalStore } from 'react'
import { useProfileStore } from '@/store/profileStore'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const mql = window.matchMedia(QUERY)
  mql.addEventListener?.('change', onChange)
  return () => mql.removeEventListener?.('change', onChange)
}

function getSnapshot(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(QUERY).matches
}

/**
 * true si Windows/el navegador piden reducir animaciones o si en Ajustes se
 * eligió "Animaciones: Reducidas". Se actualiza en vivo.
 */
export function usePrefersReducedMotion(): boolean {
  const system = useSyncExternalStore(subscribe, getSnapshot, () => false)
  const app = useProfileStore((s) => s.profile?.motion === 'reducido')
  return system || app
}
