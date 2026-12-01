'use client'

import * as React from 'react'
import { Tooltip as TooltipPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils/cn'

/** Tooltip sobrio (Radix). Requiere un TooltipProvider arriba en el árbol. */
export const TooltipProvider = TooltipPrimitive.Provider
export const Tooltip = TooltipPrimitive.Root
export const TooltipTrigger = TooltipPrimitive.Trigger

export function TooltipContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          'z-50 rounded-item bg-elevated border border-border px-2 py-1 text-xs text-foreground shadow-float',
          'data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 duration-(--motion-fast)',
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  )
}
