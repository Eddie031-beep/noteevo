'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: LucideIcon
  /** Nombre de la propiedad para lectores de pantalla ("Fecha", "Hora"…). */
  name: string
  /** Lo elegido, tal como se muestra ("Hoy", "09:00–10:00"…). */
  label: string
  /** Hay un valor elegido: el chip se ve "lleno". */
  active?: boolean
  /** Clase del icono (color de prioridad, de Importante…). */
  iconClassName?: string
}

/** Botón de la fila de propiedades de una tarea; abre su panel. */
const PropertyChip = forwardRef<HTMLButtonElement, Props>(function PropertyChip(
  { icon: Icon, name, label, active, iconClassName, className, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={`${name}: ${label}`}
      className={cn(
        'inline-flex items-center gap-1.5 h-8 max-w-[12rem] px-2.5 rounded-control border text-xs transition cursor-pointer outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent/50 data-[state=open]:border-accent/60',
        active
          ? 'border-border bg-surface text-foreground'
          : 'border-dashed border-border bg-transparent text-muted hover:text-foreground',
        'hover:border-accent/40',
        className
      )}
      {...props}
    >
      <Icon size={13} className={cn('shrink-0', iconClassName)} aria-hidden="true" />
      <span className="truncate">{label}</span>
    </button>
  )
})

export default PropertyChip
