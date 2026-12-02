import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserProfile } from '@/types'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }))
const profile = {
  id: 'local', display_name: null, bio: null, theme: 'dark', accent: 'vino', ui_size: 'normal', motion: 'normal',
  editor_spellcheck: true, editor_width: 'normal', start_view: 'home', default_notebook_id: null, week_starts_on: 1,
  remind_7d: true, remind_1d: true, native_notifications: true, close_to_tray: true,
  editor_font_family: 'sans', editor_font_size: 16, editor_line_height: 1.7,
} as unknown as UserProfile
const updateProfile = vi.fn(async (p: Partial<UserProfile>) => ({ ...profile, ...p }))
vi.mock('@/lib/db/settings', () => ({
  getProfile: vi.fn(async () => profile),
  updateProfile: (p: Partial<UserProfile>) => updateProfile(p),
}))
vi.mock('@/lib/db/notebooks', () => ({
  getNotebooks: vi.fn(async () => [{ id: 'nb1', user_id: 'local', name: 'Trabajo', description: null, created_at: '', updated_at: '' }]),
}))
vi.mock('@/components/settings/AiKeySettings', () => ({ default: () => null }))
vi.mock('@/components/settings/BackupSettings', () => ({ default: () => null }))

import SettingsPage from '@/app/(dashboard)/dashboard/settings/page'

beforeEach(() => updateProfile.mockClear())

async function openTab(name: string) {
  const user = userEvent.setup()
  render(<SettingsPage />)
  await user.click(await screen.findByRole('button', { name }))
  return user
}

describe('Configuración', () => {
  it('ya no ofrece Idioma ni Zona horaria', async () => {
    render(<SettingsPage />)
    await screen.findByRole('button', { name: 'Apariencia' })
    for (const tab of ['Apariencia', 'Editor', 'General']) {
      await userEvent.setup().click(screen.getByRole('button', { name: tab }))
      expect(screen.queryByText('Idioma')).toBeNull()
      expect(screen.queryByText('Zona horaria')).toBeNull()
    }
  })

  it('Apariencia: acento, tamaño y animaciones; elegir Azul se guarda al instante', async () => {
    const user = await openTab('Apariencia')
    expect(screen.getByText('Color de acento')).toBeInTheDocument()
    expect(screen.getByText('Tamaño de la interfaz')).toBeInTheDocument()
    expect(screen.getByText('Animaciones')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Azul' }))
    expect(updateProfile).toHaveBeenCalledWith({ accent: 'azul' })
    expect(screen.getByRole('radio', { name: 'Azul' })).toHaveAttribute('aria-checked', 'true')
  })

  it('Editor: corrector ortográfico y ancho del texto', async () => {
    const user = await openTab('Editor')
    expect(screen.getByText('Ancho del texto')).toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'Corrector ortográfico' }))
    expect(updateProfile).toHaveBeenCalledWith({ editor_spellcheck: false })
  })

  it('General: inicio, libreta por defecto, semana, recordatorios y ventana', async () => {
    const user = await openTab('General')
    for (const label of ['Al abrir', 'Libreta por defecto', 'La semana empieza', 'Recordatorios', 'Al cerrar la ventana']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    await user.click(screen.getByRole('switch', { name: 'Avisar 7 días antes' }))
    expect(updateProfile).toHaveBeenCalledWith({ remind_7d: false })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Libreta por defecto' }), 'nb1')
    expect(updateProfile).toHaveBeenCalledWith({ default_notebook_id: 'nb1' })
  })
})
