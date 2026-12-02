// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8')

function block(selector: RegExp): string {
  const m = css.match(selector)
  if (!m) throw new Error(`no se encontró el bloque ${selector}`)
  return m[1]
}

function token(src: string, name: string): string {
  const m = src.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!m) throw new Error(`falta --color-${name}`)
  return m[1]
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const dark = block(/@theme\s*\{([\s\S]*?)\}/)
const light = block(/\[data-theme='light'\]\s*\{([\s\S]*?)\}/)

describe('contraste de la paleta', () => {
  for (const [name, theme] of [['oscuro', dark], ['claro', light]] as const) {
    it(`texto sutil y atenuado cumplen AA sobre todas las superficies (${name})`, () => {
      for (const surface of ['panel', 'surface', 'elevated']) {
        expect(contrast(token(theme, 'subtle'), token(theme, surface))).toBeGreaterThanOrEqual(4.5)
        expect(contrast(token(theme, 'muted'), token(theme, surface))).toBeGreaterThanOrEqual(4.5)
      }
    })
  }

  it('el texto blanco cumple AA sobre el acento por defecto (oscuro y claro)', () => {
    expect(contrast('#ffffff', token(dark, 'accent'))).toBeGreaterThanOrEqual(4.5)
    expect(contrast('#ffffff', token(light, 'accent'))).toBeGreaterThanOrEqual(4.5)
  })

  for (const accent of ['azul', 'verde', 'ambar', 'grafito']) {
    it(`acento ${accent}: texto blanco AA en oscuro y en claro`, () => {
      const darkAccent = block(new RegExp(`:root:not\\(\\[data-theme='light'\\]\\)\\[data-accent='${accent}'\\]\\s*\\{([\\s\\S]*?)\\}`))
      const lightAccent = block(new RegExp(`\\[data-theme='light'\\]\\[data-accent='${accent}'\\]\\s*\\{([\\s\\S]*?)\\}`))
      expect(contrast('#ffffff', token(darkAccent, 'accent'))).toBeGreaterThanOrEqual(4.5)
      expect(contrast('#ffffff', token(lightAccent, 'accent'))).toBeGreaterThanOrEqual(4.5)
      token(darkAccent, 'accent-light')
      token(lightAccent, 'accent-light')
    })

    it(`acento ${accent}: el texto en color de acento se distingue sobre las tarjetas oscuras (≥3:1)`, () => {
      const darkAccent = block(new RegExp(`:root:not\\(\\[data-theme='light'\\]\\)\\[data-accent='${accent}'\\]\\s*\\{([\\s\\S]*?)\\}`))
      expect(contrast(token(darkAccent, 'accent'), token(dark, 'surface'))).toBeGreaterThanOrEqual(3)
    })
  }

  it('animaciones reducidas desde Ajustes apagan animaciones y transiciones', () => {
    const reduced = block(/\[data-motion='reducido'\][^{]*\{([\s\S]*?)\}/)
    expect(reduced).toMatch(/animation-duration:\s*0\.01ms !important/)
    expect(reduced).toMatch(/transition-duration:\s*0\.01ms !important/)
  })

  for (const [name, theme] of [['oscuro', dark], ['claro', light]] as const) {
    it(`prioridades e Importante se distinguen sobre las tarjetas (${name})`, () => {
      for (const t of ['priority-low', 'priority-medium', 'priority-high', 'flag']) {
        expect(contrast(token(theme, t), token(theme, 'surface')), t).toBeGreaterThanOrEqual(3)
      }
    })
  }

  it('en claro los flotantes son más claros que las tarjetas', () => {
    expect(luminance(token(light, 'elevated'))).toBeGreaterThan(luminance(token(light, 'surface')))
  })
})
