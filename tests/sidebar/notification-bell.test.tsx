import { useRef } from 'react'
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

  it('el panel sale pegado al borde derecho del panel lateral, no encima de él', async () => {
    const user = userEvent.setup()
    const rect = (left: number, top: number, width: number, height: number) =>
      ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect
    function Harness() {
      const ref = useRef<HTMLElement>(null)
      return (
        <aside ref={ref} data-testid="aside">
          <NotificationBell collapsed anchorRef={ref} />
        </aside>
      )
    }
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.getAttribute('data-testid') === 'aside') return rect(0, 0, 240, 800)
      if (this.tagName === 'BUTTON') return rect(10, 760, 90, 30)
      return rect(0, 0, 320, 200)
    })
    // jsdom no tiene viewport: sin esto floating-ui ve un área de 0×0 y lo empuja todo a x=0.
    const html = document.documentElement
    Object.defineProperty(html, 'clientWidth', { configurable: true, value: 1280 })
    Object.defineProperty(html, 'clientHeight', { configurable: true, value: 800 })
    try {
      render(<TooltipProvider><Harness /></TooltipProvider>)
      await user.click(screen.getByRole('button', { name: /Notificaciones/ }))
      const panel = await screen.findByRole('dialog')
      const wrapper = panel.closest('[data-radix-popper-content-wrapper]') as HTMLElement
      await vi.waitFor(() => {
        const m = wrapper.style.transform.match(/translate\((-?[\d.]+)px/)
        expect(Number(m?.[1])).toBeGreaterThanOrEqual(240)
      })
    } finally {
      spy.mockRestore()
      delete (html as unknown as Record<string, unknown>).clientWidth
      delete (html as unknown as Record<string, unknown>).clientHeight
    }
  })
})

