import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { UserProfile } from '@/types'

const enable = vi.fn()
vi.mock('@formkit/auto-animate/react', () => ({ useAutoAnimate: () => [() => {}, enable] }))

import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion'
import { useCalmAutoAnimate } from '@/hooks/useCalmAutoAnimate'
import { useProfileStore } from '@/store/profileStore'

beforeEach(() => {
  enable.mockReset()
  useProfileStore.setState({ profile: { motion: 'normal' } as UserProfile })
})

describe('"Animaciones: Reducidas" de Ajustes', () => {
  it('cuenta como reducir movimiento aunque Windows no lo pida', () => {
    useProfileStore.setState({ profile: { motion: 'reducido' } as UserProfile })
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(true)
  })

  it('con animaciones normales y Windows sin preferencia, no reduce', () => {
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
  })

  it('apaga las listas animadas (auto-animate)', () => {
    useProfileStore.setState({ profile: { motion: 'reducido' } as UserProfile })
    renderHook(() => useCalmAutoAnimate())
    expect(enable).toHaveBeenLastCalledWith(false)
  })
})
