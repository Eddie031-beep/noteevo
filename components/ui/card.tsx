import * as React from 'react'
import { cn } from '@/lib/utils/cn'

/**
 * Tarjeta "Borde fino": la única forma de cuadro dentro de la página.
 * `interactive` para tarjetas clicables (reaccionan al pasar el ratón).
 */
export function Card({
  className,
  interactive = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      data-slot="card"
      className={cn(
        'bg-surface border border-border rounded-card',
        interactive &&
          'cursor-pointer transition-colors duration-(--motion-fast) hover:border-accent/30',
        className
      )}
      {...props}
    />
  )
}
