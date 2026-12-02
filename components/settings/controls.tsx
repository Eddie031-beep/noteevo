'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/** Fila de Ajustes: título, explicación opcional y el control a la derecha o debajo. */
export function SettingRow({
  label,
  hint,
  children,
  stacked = false,
}: {
  label: string
  hint?: string
  children: ReactNode
  stacked?: boolean
}) {
  return (
    <div className={cn('py-4 first:pt-0 last:pb-0', stacked ? 'space-y-3' : 'flex items-center justify-between gap-6')}>
      <div className="min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint && <p className="text-xs text-muted mt-0.5 leading-relaxed">{hint}</p>}
      </div>
      <div className={stacked ? undefined : 'shrink-0'}>{children}</div>
    </div>
  )
}

/** Sección con borde fino que agrupa varias filas. */
export function SettingSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-1 text-[11px] font-medium uppercase tracking-[0.06em] text-subtle">{title}</h2>
      <div className="p-4 bg-surface border border-border rounded-card divide-y divide-border">{children}</div>
    </section>
  )
}

/** Opciones excluyentes (radiogroup accesible). */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string; swatch?: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 p-1 bg-background border border-border rounded-control">
      {options.map((o) => {
        const checked = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => { if (!checked) onChange(o.value) }}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-item text-xs font-medium transition-colors duration-(--motion-fast) cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
              checked ? 'bg-elevated text-foreground shadow-float' : 'text-muted hover:text-foreground'
            )}
          >
            {o.swatch && (
              <span aria-hidden className="w-3 h-3 rounded-full border border-foreground/20" style={{ background: o.swatch }} />
            )}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Interruptor sí/no (role="switch"). */
export function Switch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-(--motion-base) cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
        checked ? 'bg-accent border-accent' : 'bg-elevated border-border'
      )}
    >
      <span
        aria-hidden
        className={cn(
          'inline-block h-3.5 w-3.5 rounded-full bg-white shadow-float transition-transform duration-(--motion-base) ease-(--ease-out)',
          checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
        )}
      />
    </button>
  )
}
