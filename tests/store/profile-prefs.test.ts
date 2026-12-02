import { describe, it, expect, vi, beforeEach } from 'vitest'

const updateProfile = vi.fn()
vi.mock('@/lib/db/settings', () => ({ updateProfile: (p: unknown) => updateProfile(p) }))

import { useProfileStore } from '@/store/profileStore'
import type { UserProfile } from '@/types'

const base = { id: 'local', accent: 'vino', remind_7d: true } as UserProfile

beforeEach(() => {
  updateProfile.mockReset()
  useProfileStore.setState({ profile: base })
})

describe('profileStore.updatePrefs', () => {
  it('aplica el cambio al instante y guarda el perfil devuelto', async () => {
    let resolve!: (p: UserProfile) => void
    updateProfile.mockReturnValue(new Promise<UserProfile>((r) => { resolve = r }))
    const pending = useProfileStore.getState().updatePrefs({ accent: 'azul' })
    expect(useProfileStore.getState().profile?.accent).toBe('azul')
    resolve({ ...base, accent: 'azul', remind_7d: true })
    await pending
    expect(updateProfile).toHaveBeenCalledWith({ accent: 'azul' })
    expect(useProfileStore.getState().profile?.accent).toBe('azul')
  })

  it('si guardar falla, vuelve al valor anterior y avisa en español', async () => {
    updateProfile.mockRejectedValue(new Error('disco lleno'))
    await expect(useProfileStore.getState().updatePrefs({ remind_7d: false })).rejects.toThrow('No se pudo guardar el ajuste')
    expect(useProfileStore.getState().profile?.remind_7d).toBe(true)
  })
})
