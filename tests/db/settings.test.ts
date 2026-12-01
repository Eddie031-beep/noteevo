// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { getProfile, updateProfile } from '@/lib/db/settings'

beforeEach(async () => { await createTestDb() })
afterEach(() => setDbForTests(null))

describe('ajustes locales (perfil)', () => {
  it('devuelve defaults en una base vacía', async () => {
    const p = await getProfile()
    expect(p.theme).toBe('dark')
    expect(p.language).toBe('es')
    expect(p.editor_font_family).toBe('sans')
    expect(p.editor_font_size).toBe(16)
    expect(p.editor_line_height).toBe(1.7)
    expect(p.onboarding_completed).toBe(false)
  })

  it('updateProfile mezcla con lo guardado', async () => {
    await updateProfile({ theme: 'light' })
    const p = await updateProfile({ onboarding_completed: true })
    expect(p.theme).toBe('light')
    expect(p.onboarding_completed).toBe(true)
    expect((await getProfile()).theme).toBe('light')
  })
})
