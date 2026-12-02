import { describe, it, expect, vi, beforeEach } from 'vitest'

const invoke = vi.fn(async () => {})
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a: unknown[]) => invoke(...(a as [])) }))
vi.mock('@/lib/db/driver', () => ({ isTauri: () => true }))

import { registerPendingSave } from '@/lib/desktop/pending-saves'
import { handleCloseRequested } from '@/lib/desktop/window'

beforeEach(() => invoke.mockClear())

describe('salir con "Al cerrar la ventana: Salir"', () => {
  it('guarda lo pendiente del editor antes de cerrar la app', async () => {
    const order: string[] = []
    const unregister = registerPendingSave(async () => {
      await new Promise((r) => setTimeout(r, 30))
      order.push('guardado')
    })
    invoke.mockImplementation(async () => { order.push('salir') })
    await handleCloseRequested()
    expect(order).toEqual(['guardado', 'salir'])
    expect(invoke).toHaveBeenCalledWith('exit_app')
    unregister()
  })

  it('si un guardado falla, igual sale', async () => {
    const unregister = registerPendingSave(async () => { throw new Error('disco') })
    await handleCloseRequested()
    expect(invoke).toHaveBeenCalledWith('exit_app')
    unregister()
  })
})
