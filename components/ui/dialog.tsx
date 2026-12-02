'use client'

import * as React from 'react'
import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils/cn'

/** Ventana "Borde fino" (Radix Dialog): foco atrapado, Esc cierra, foco vuelve al disparador. */
export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close
export const DialogPortal = DialogPrimitive.Portal

export function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-black/60',
        'data-[state=open]:animate-in data-[state=open]:fade-in-0 duration-(--motion-base)',
        className
      )}
      {...props}
    />
  )
}

export function DialogContent({
  className,
  children,
  showClose = true,
  overlayClassName,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & { showClose?: boolean; overlayClassName?: string }) {
  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          // Siempre cabe en la ventana: 1rem de margen y scroll propio si el contenido es alto.
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto -translate-x-1/2 -translate-y-1/2',
          'bg-panel text-foreground border border-border rounded-window shadow-window p-5 outline-none',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.97] duration-(--motion-slow)',
          className
        )}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            className="absolute right-3 top-3 p-1.5 rounded-item text-muted hover:text-foreground hover:bg-foreground/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            aria-label="Cerrar"
          >
            <X size={16} />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-1 mb-4 pr-8', className)} {...props} />
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="dialog-footer" className={cn('flex justify-end gap-2 mt-5', className)} {...props} />
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn('text-base font-semibold text-foreground', className)} {...props} />
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn('text-sm text-muted', className)} {...props} />
}

/**
 * Atajo para las ventanas existentes (Phase 20): siempre abierta mientras se
 * monta; Esc, clic fuera o la X llaman a onClose. Con `dismissible={false}`
 * (p. ej. mientras guarda o importa) solo se cierra con sus propios botones.
 * `title` da el nombre accesible (visible o solo para lectores con `titleHidden`).
 */
export function Modal({
  onClose,
  title,
  titleHidden = true,
  className,
  showClose = false,
  dismissible = true,
  children,
}: {
  onClose: () => void
  title: string
  titleHidden?: boolean
  className?: string
  showClose?: boolean
  dismissible?: boolean
  children: React.ReactNode
}) {
  const block = (e: Event) => { if (!dismissible) e.preventDefault() }
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent
        className={cn('p-0', className)}
        showClose={showClose}
        aria-describedby={undefined}
        onEscapeKeyDown={block}
        onInteractOutside={block}
      >
        <DialogTitle className={titleHidden ? 'sr-only' : undefined}>{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  )
}
