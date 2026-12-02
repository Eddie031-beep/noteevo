import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * Cortina diagonal (Phase 20): descubre su contenido desde la esquina superior
 * izquierda con la animación CSS `.curtain-reveal` (sin clip-path residual).
 * `revealKey` la repite solo cuando cambia (p. ej. la vista activa); "reducir
 * animaciones" la anula desde la regla global de globals.css.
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
  return (
    <div key={revealKey} className={cn('curtain-reveal [--curtain-radius:0px]', className)}>
      {children}
    </div>
  )
}
