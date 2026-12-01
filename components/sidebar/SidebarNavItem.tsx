'use client'

import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils/cn'
import { spring } from '@/lib/motion/tokens'

/**
 * Ítem del panel "Calma". El indicador activo (fondo + barrita vino) es un
 * único elemento compartido por layoutId: se desliza entre secciones.
 */
export function SidebarNavItem({
  icon,
  label,
  active = false,
  collapsed,
  count,
  onClick,
  testId,
}: {
  icon: ReactNode
  label: string
  active?: boolean
  collapsed: boolean
  count?: number
  onClick: () => void
  testId?: string
}) {
  const button = (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      data-testid={testId}
      onClick={onClick}
      className={cn(
        'relative w-full flex items-center rounded-control transition-colors duration-(--motion-fast) cursor-pointer outline-none',
        'focus-visible:ring-2 focus-visible:ring-accent/40',
        collapsed ? 'justify-center p-2' : 'gap-2.5 px-3 py-1.5',
        active ? 'text-foreground' : 'text-muted hover:text-foreground hover:bg-foreground/[0.04]'
      )}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active"
          transition={spring}
          className="absolute inset-0 rounded-control bg-surface"
        >
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-[2px] rounded-full bg-accent" />
        </motion.span>
      )}
      <span className="relative shrink-0 flex">{icon}</span>
      {!collapsed && (
        <>
          <span className="relative text-sm flex-1 text-left truncate">{label}</span>
          {count !== undefined && count > 0 && (
            <span className="relative ml-auto text-[11px] tabular-nums text-subtle">{count > 999 ? '999+' : count}</span>
          )}
        </>
      )}
      {collapsed && count !== undefined && count > 0 && (
        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-accent" />
      )}
    </button>
  )

  if (!collapsed) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}
