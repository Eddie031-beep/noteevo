'use client'

import { useState } from 'react'
import { useCalmAutoAnimate } from '@/hooks/useCalmAutoAnimate'
import { Bell, Clock, X, CheckCheck, Trash2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import { useNotifications } from '@/hooks/useNotifications'
import { Popover, PopoverAnchor, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'
import type { Notification, NotificationType } from '@/types'

const typeIcon: Record<NotificationType, React.ReactNode> = {
  task_reminder: <Clock size={14} />,
}

/**
 * Campana del pie del panel "Calma" (Phase 20). El panel es un Popover que
 * entra con la cortina diagonal. Con `anchorRef` (el <aside>) sale pegado al
 * borde derecho del panel lateral, alineado abajo, en vez de montarse encima.
 * Sin emojis: iconos de línea.
 */
export default function NotificationBell({
  collapsed,
  anchorRef,
}: {
  collapsed: boolean
  anchorRef?: React.RefObject<HTMLElement | null>
}) {
  const { notifications, unreadCount, markAsRead, markAllRead, deleteNotification } = useNotifications()
  const [open, setOpen] = useState(false)
  const [listRef] = useCalmAutoAnimate()

  const handleOpenItem = async (n: Notification) => {
    if (!n.is_read) await markAsRead(n.id)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {anchorRef && <PopoverAnchor virtualRef={anchorRef as React.RefObject<HTMLElement>} />}
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : 'Notificaciones'}
          title="Notificaciones"
          className={cn(
            'flex-1 flex items-center justify-center gap-2.5 p-2 rounded-control text-muted hover:text-foreground hover:bg-foreground/[0.04] transition-colors duration-(--motion-fast) cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
            open && 'text-foreground bg-foreground/[0.04]',
            !collapsed && 'justify-start px-3'
          )}
        >
          <span className="relative shrink-0 flex">
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1.5 min-w-[15px] h-[15px] px-0.5 bg-accent text-white text-[9px] font-semibold rounded-full flex items-center justify-center leading-none">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </span>
          {!collapsed && <span className="text-sm">Notificaciones</span>}
        </button>
      </PopoverTrigger>

      <PopoverContent
        reveal="curtain"
        side="right"
        align="end"
        sideOffset={8}
        alignOffset={8}
        role="dialog"
        aria-label="Notificaciones"
        className="w-80 p-0 flex flex-col max-h-[420px]"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <span className="text-sm font-semibold text-foreground">
            Notificaciones
            {unreadCount > 0 && <span className="ml-2 text-xs font-normal text-subtle">{unreadCount} sin leer</span>}
          </span>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1 px-1.5 py-1 rounded-item text-xs text-muted hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
              >
                <CheckCheck size={13} />
                Marcar todas
              </button>
            )}
            <PopoverClose
              aria-label="Cerrar notificaciones"
              className="p-1 rounded-item text-subtle hover:text-foreground hover:bg-foreground/5 transition-colors cursor-pointer"
            >
              <X size={13} />
            </PopoverClose>
          </div>
        </div>

        <div ref={listRef} className="overflow-y-auto flex-1 min-h-0 p-1">
          {notifications.length === 0 ? (
            <div className="py-10 text-center">
              <Bell size={20} className="mx-auto mb-2 text-subtle" />
              <p className="text-xs text-muted">Sin notificaciones</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenItem(n)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleOpenItem(n) }}
                className={cn(
                  'group flex items-start gap-3 px-3 py-2.5 rounded-item cursor-pointer transition-colors outline-none focus-visible:bg-foreground/5',
                  n.is_read ? 'hover:bg-foreground/[0.04]' : 'bg-accent/[0.06] hover:bg-accent/10'
                )}
              >
                <span className={cn('mt-0.5 shrink-0', n.is_read ? 'text-subtle' : 'text-accent')}>
                  {typeIcon[n.type] ?? <Bell size={14} />}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={cn('text-xs font-medium truncate', n.is_read ? 'text-muted' : 'text-foreground')}>{n.title}</p>
                  {n.body && <p className="text-xs text-muted mt-0.5 line-clamp-2">{n.body}</p>}
                  <p className="text-[11px] text-subtle mt-1">
                    {formatDistanceToNow(new Date(n.created_at), { locale: es, addSuffix: true })}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Eliminar notificación"
                  onClick={(e) => { e.stopPropagation(); deleteNotification(n.id) }}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 p-1 rounded-item text-subtle hover:text-danger transition cursor-pointer shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
