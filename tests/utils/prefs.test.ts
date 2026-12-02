import { describe, it, expect, vi } from 'vitest'
import { applyPrefs, ACCENTS } from '@/lib/prefs/apply'

describe('applyPrefs', () => {
  it('fija acento, tamaño de interfaz y animaciones en <html>', () => {
    const root = document.createElement('html')
    applyPrefs({ accent: 'azul', ui_size: 'amplio', motion: 'reducido' }, root)
    expect(root.dataset.accent).toBe('azul')
    expect(root.dataset.uiSize).toBe('amplio')
    expect(root.dataset.motion).toBe('reducido')
  })

  it('sin preferencias usa vino, normal y animaciones normales', () => {
    const root = document.createElement('html')
    applyPrefs({}, root)
    expect(root.dataset.accent).toBe('vino')
    expect(root.dataset.uiSize).toBe('normal')
    expect(root.dataset.motion).toBe('normal')
  })

  it('PrefsApplier aplica el perfil cargado y lo recuerda para el próximo arranque', async () => {
    const { render } = await import('@testing-library/react')
    const { createElement } = await import('react')
    const { default: PrefsApplier } = await import('@/components/PrefsApplier')
    const { useProfileStore } = await import('@/store/profileStore')
    useProfileStore.setState({ profile: { accent: 'verde', ui_size: 'compacto', motion: 'normal' } as never })
    render(createElement(PrefsApplier))
    expect(document.documentElement.dataset.accent).toBe('verde')
    expect(document.documentElement.dataset.uiSize).toBe('compacto')
    expect(JSON.parse(localStorage.getItem('noteevo-prefs') ?? '{}')).toEqual({ accent: 'verde', ui_size: 'compacto', motion: 'normal' })
  })

  it('PrefsApplier avisa a la ventana de escritorio si cerrar debe ir a la bandeja', async () => {
    const win = await import('@/lib/desktop/window')
    const spy = vi.spyOn(win, 'setCloseToTray').mockResolvedValue()
    const { render } = await import('@testing-library/react')
    const { createElement } = await import('react')
    const { default: PrefsApplier } = await import('@/components/PrefsApplier')
    const { useProfileStore } = await import('@/store/profileStore')
    useProfileStore.setState({ profile: { close_to_tray: false } as never })
    render(createElement(PrefsApplier))
    expect(spy).toHaveBeenCalledWith(false)
    spy.mockRestore()
  })

  it('ofrece cinco acentos con nombre en español', () => {
    expect(ACCENTS.map((a) => a.label)).toEqual(['Vino', 'Azul', 'Verde', 'Ámbar', 'Grafito'])
  })
})
