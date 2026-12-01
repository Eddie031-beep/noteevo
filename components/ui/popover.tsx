'use client'

import * as React from 'react'
import { Popover as PopoverPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils/cn'
import { FLOAT_SURFACE, FLOAT_POP } from './dropdown-menu'

/** Panel flotante "Borde fino" (Radix Popover). `reveal` elige la entrada: "pop" o "curtain". */
export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverAnchor = PopoverPrimitive.Anchor
export const PopoverClose = PopoverPrimitive.Close

export function PopoverContent({
  className,
  align = 'start',
  sideOffset = 6,
  reveal = 'pop',
  children,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content> & { reveal?: 'pop' | 'curtain' }) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        data-reveal={reveal}
        align={align}
        sideOffset={sideOffset}
        className={cn(FLOAT_SURFACE, reveal === 'pop' ? FLOAT_POP : 'curtain-reveal', 'p-2 w-72', className)}
        {...props}
      >
        {children}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  )
}
