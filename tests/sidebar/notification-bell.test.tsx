import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/hooks/useNotifications', () => ({
  useNotifications: () => ({
    notifications: [
      { id: '1', user_id: 'local', type: 'task_reminder', title: 'Tarea próxima: Pagar luz', body: 'Vence mañana (2026-12-02)', data: null, is_read: false, created_at: new Date().toISOString() },
      { id: '2', user_id: 'local', type: 'task_reminder', title: 'Tarea próxima: Informe', body: 'Vence en 3 días (2026-12-04)', data: null, is_read: true, created_at: new Date().toISOString() },
    ],
    loading: false,
    unreadCount: 1,
    markAsRead: vi.fn(),
    markAllRead: vi.fn(),
    deleteNotification: vi.fn(),
  }),
}))

import NotificationBell from '@/components/sidebar/NotificationBell'
import { TooltipProvider } from '@/components/ui/tooltip'

describe('Panel de notificaciones', () => {
  it('se abre con teclado, sin emojis, con cortina, y Esc lo cierra devolviendo el foco', async () => {
    const user = userEvent.setup()
    render(<TooltipProvider><NotificationBell collapsed /></TooltipProvider>)
    const bell = screen.getByRole('button', { name: /Notificaciones/ })
    bell.focus()
    await user.keyboard('{Enter}')
    const panel = await screen.findByRole('dialog')
    expect(panel).toHaveTextContent('Tarea próxima: Pagar luz')
    expect(panel.textContent ?? '').not.toMatch(/\p{Extended_Pictographic}/u)
    expect(panel.getAttribute('data-reveal')).toBe('curtain')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(bell).toHaveFocus()
  })
})
