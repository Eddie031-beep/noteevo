import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/dashboard' }))
vi.mock('@/lib/db/search', () => ({ searchNotes: vi.fn(async () => []) }))
vi.mock('@/lib/db/settings', () => ({ updateProfile: vi.fn(async () => ({})) }))
vi.mock('@/lib/db/notes', () => ({ createNote: vi.fn() }))

import CommandPalette from '@/components/command/CommandPalette'
import { useUIStore } from '@/store/uiStore'

beforeEach(() => {
  useUIStore.setState({ isCommandPaletteOpen: true, currentView: 'home', searchQuery: '' })
})

describe('Paleta Ctrl+K', () => {
  it('"Ver todos los resultados" lleva a la vista de búsqueda con la consulta', async () => {
    const user = userEvent.setup()
    render(<CommandPalette />)
    await user.type(await screen.findByRole('textbox'), 'recetas')
    await user.click(await screen.findByText('Ver todos los resultados de «recetas»'))
    const s = useUIStore.getState()
    expect(s.currentView).toBe('search')
    expect(s.searchQuery).toBe('recetas')
    expect(s.isCommandPaletteOpen).toBe(false)
  })

  it('ofrece "Importar notas" y abre el importador', async () => {
    const user = userEvent.setup()
    useUIStore.setState({ isImportOpen: false })
    render(<CommandPalette />)
    await user.click(await screen.findByText('Importar notas'))
    expect(useUIStore.getState().isImportOpen).toBe(true)
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(false)
  })
})
