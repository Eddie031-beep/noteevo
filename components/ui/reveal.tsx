'use client'

import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { revealFromTopLeft } from '@/lib/motion/tokens'

/**
 * Cortina diagonal (Phase 20): descubre su contenido desde la esquina superior
 * izquierda. `revealKey` hace que se repita solo cuando cambia (p. ej. la vista
 * activa); con "reducir animaciones" se muestra sin movimiento.
 */
export function Reveal({
  children,
  className,
  revealKey,
}: {
  children: ReactNode
  className?: string
  revealKey?: string
}) {
  const reduce = usePrefersReducedMotion()
  if (reduce) {
    return <div key={revealKey} className={className}>{children}</div>
  }
  return (
    <motion.div
      key={revealKey}
      className={className}
      initial={revealFromTopLeft.initial}
      animate={revealFromTopLeft.animate}
      transition={revealFromTopLeft.transition}
    >
      {children}
    </motion.div>
  )
}
