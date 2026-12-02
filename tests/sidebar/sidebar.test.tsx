import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/dashboard',
}))
vi.mock('@/lib/db/notebooks', () => ({
  getNotebooks: vi.fn(async () => [{ id: 'nb1', user_id: 'local', name: 'Trabajo', description: null, created_at: '', updated_at: '' }]),
  getNotebookNoteCounts: vi.fn(async () => ({ nb1: 3 })),
  createNotebook: vi.fn(), deleteNotebook: vi.fn(), updateNotebook: vi.fn(),
}))
vi.mock('@/lib/db/notes', () => ({ getNotesByNotebook: vi.fn(async () => []) }))
vi.mock('@/lib/db/tags', () => ({ getTags: vi.fn(async () => []) }))
vi.mock('@/lib/db/tasks', () => ({ getPendingTaskCount: vi.fn(async () => 2) }))
vi.mock('@/lib/db/settings', () => ({ getProfile: vi.fn(async () => null), updateProfile: vi.fn(async () => ({})) }))
vi.mock('@/hooks/useNotifications', () => ({
  useNotifications: () => ({ notifications: [], loading: false, unreadCount: 0, markAsRead: vi.fn(), markAllRead: vi.fn(), deleteNotification: vi.fn() }),
}))

import Sidebar from '@/components/sidebar/Sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useUIStore } from '@/store/uiStore'

function renderSidebar() {
  return render(<TooltipProvider><Sidebar /></TooltipProvider>)
}

beforeEach(() => {
  localStorage.clear()
  useUIStore.setState({ isCommandPaletteOpen: false, currentView: 'home', isSidebarCollapsed: false })
})

describe('Sidebar "Calma"', () => {
  it('el buscador abre la paleta Ctrl+K', async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.click(screen.getByTestId('sidebar-search'))
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(true)
  })

  it('"Organizar" empieza plegado y se despliega al pulsarlo', async () => {
    const user = userEvent.setup()
    renderSidebar()
    expect(screen.queryByRole('button', { name: 'Papelera' })).toBeNull()
    await user.click(screen.getByRole('button', { name: /Organizar/ }))
    expect(screen.getByRole('button', { name: 'Papelera' })).toBeInTheDocument()
  })

  it('no hay campo de búsqueda escribible en el panel', () => {
    renderSidebar()
    const aside = screen.getByRole('complementary')
    expect(within(aside).queryAllByRole('textbox')).toHaveLength(0)
  })

  it('muestra el conteo de notas de cada libreta', async () => {
    renderSidebar()
    expect(await screen.findByText('Trabajo')).toBeInTheDocument()
    expect(await screen.findByTestId('notebook-count-nb1')).toHaveTextContent('3')
  })

  it('la cabecera no esconde un menú y tiene un botón visible para plegar', async () => {
    const user = userEvent.setup()
    renderSidebar()
    expect(screen.queryByTestId('account-menu-btn')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Plegar panel' }))
    expect(useUIStore.getState().isSidebarCollapsed).toBe(true)
  })

  it('plegado, el botón "Expandir panel" se ve y se usa con teclado', async () => {
    const user = userEvent.setup()
    useUIStore.setState({ isSidebarCollapsed: true })
    renderSidebar()
    const expand = screen.getByRole('button', { name: 'Expandir panel' })
    expand.focus()
    await user.keyboard('{Enter}')
    expect(useUIStore.getState().isSidebarCollapsed).toBe(false)
  })
})
