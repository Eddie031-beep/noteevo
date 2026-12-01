'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  getNotifications,
  markAsRead as markAsReadLib,
  markAllRead as markAllReadLib,
  deleteNotification as deleteNotificationLib,
  NOTIFICATIONS_CHANGED,
} from '@/lib/db/notifications'
import type { Notification } from '@/types'

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await getNotifications()
      setNotifications(data)
    } catch {
      // silencioso
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Carga inicial de notificaciones al montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  // Sin Realtime: los recordatorios locales emiten NOTIFICATIONS_CHANGED al crearse.
  useEffect(() => {
    const onChange = () => { void load() }
    window.addEventListener(NOTIFICATIONS_CHANGED, onChange)
    return () => window.removeEventListener(NOTIFICATIONS_CHANGED, onChange)
  }, [load])

  const markAsRead = useCallback(async (id: string) => {
    await markAsReadLib(id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
  }, [])

  const markAllRead = useCallback(async () => {
    await markAllReadLib()
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }, [])

  const deleteNotification = useCallback(async (id: string) => {
    await deleteNotificationLib(id)
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return { notifications, loading, unreadCount, markAsRead, markAllRead, deleteNotification }
}
