import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { Reveal } from '@/components/ui/reveal'

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8')

describe('cortina diagonal (CSS)', () => {
  it('va de la esquina superior izquierda a todo el contenido', () => {
    expect(css).toMatch(/@keyframes curtainReveal\s*{\s*from\s*{\s*clip-path:\s*inset\(0% 100% 100% 0%/)
  })

  it('no deja clip-path aplicado al terminar (sombras y menús fijos intactos)', () => {
    const rule = css.match(/\.curtain-reveal\s*{([^}]*)}/)
    expect(rule).not.toBeNull()
    expect(rule![1]).toMatch(/animation:[^;]*\bbackwards\b/)
    expect(rule![1]).not.toMatch(/\bboth\b|\bforwards\b/)
  })
})

describe('Reveal', () => {
  it('usa la cortina CSS sin recorte en línea', () => {
    render(<Reveal><p>Contenido</p></Reveal>)
    const wrapper = screen.getByText('Contenido').parentElement as HTMLElement
    expect(wrapper.className).toContain('curtain-reveal')
    expect(wrapper.style.clipPath).toBe('')
  })

  it('solo se repite cuando cambia revealKey', () => {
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
