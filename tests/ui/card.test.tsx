import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card } from '@/components/ui/card'

describe('Card', () => {
  it('usa el estilo de borde fino', () => {
    render(<Card data-testid="c">Hola</Card>)
    const el = screen.getByTestId('c')
    expect(el.className).toContain('rounded-card')
    expect(el.className).toContain('bg-surface')
    expect(el.className).toContain('border-border')
    expect(el.className).not.toContain('cursor-pointer')
  })

  it('interactive añade el cursor y la reacción al pasar', () => {
    render(<Card data-testid="c" interactive>Hola</Card>)
    expect(screen.getByTestId('c').className).toContain('cursor-pointer')
  })
})
