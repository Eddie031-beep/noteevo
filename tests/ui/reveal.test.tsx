import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { Reveal } from '@/components/ui/reveal'
import { revealFromTopLeft } from '@/lib/motion/tokens'

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

afterEach(() => vi.unstubAllGlobals())

describe('revealFromTopLeft', () => {
  it('va de la esquina superior izquierda a todo el contenido', () => {
    expect(revealFromTopLeft.initial.clipPath).toBe('inset(0% 100% 100% 0% round 12px)')
    expect(revealFromTopLeft.animate.clipPath).toBe('inset(0% 0% 0% 0% round 0px)')
    expect(revealFromTopLeft.transition.duration).toBe(0.28)
  })
})

describe('Reveal', () => {
  it('arranca recortado desde la esquina superior izquierda', () => {
    mockReducedMotion(false)
    render(<Reveal><p>Contenido</p></Reveal>)
    const wrapper = screen.getByText('Contenido').parentElement as HTMLElement
    expect(wrapper.style.clipPath).toContain('inset(0% 100% 100% 0%')
  })

  it('con "reducir animaciones" no recorta ni anima', () => {
    mockReducedMotion(true)
    render(<Reveal><p>Contenido</p></Reveal>)
    const wrapper = screen.getByText('Contenido').parentElement as HTMLElement
    expect(wrapper.style.clipPath).toBe('')
  })

  it('solo se repite cuando cambia revealKey', () => {
    mockReducedMotion(false)
    const mounts = vi.fn()
    function Child() {
      useEffect(() => { mounts() }, [])
      return <p>Hijo</p>
    }
    const { rerender } = render(<Reveal revealKey="notas"><Child /></Reveal>)
    rerender(<Reveal revealKey="notas"><Child /></Reveal>)
    expect(mounts).toHaveBeenCalledTimes(1)
    rerender(<Reveal revealKey="tareas"><Child /></Reveal>)
    expect(mounts).toHaveBeenCalledTimes(2)
  })
})
