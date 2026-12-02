'use client'

import { useEffect } from 'react'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'

/**
 * useAutoAnimate que respeta "Animaciones: Reducidas" de Ajustes además de la
 * preferencia de Windows (auto-animate usa la Web Animations API, que la regla
 * CSS global no detiene).
 */
export function useCalmAutoAnimate() {
  const [ref, setEnabled] = useAutoAnimate()
  const reduce = usePrefersReducedMotion()
  useEffect(() => { setEnabled(!reduce) }, [reduce, setEnabled])
  return [ref] as const
}
