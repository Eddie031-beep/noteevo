// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { tagOptions } from '@/lib/tags/options'
import type { Tag } from '@/types'

const tag = (id: string, name: string): Tag => ({ id, name, user_id: 'local', created_at: '' })
const casas = tag('1', 'casas')
const trabajo = tag('2', 'trabajo')

describe('opciones del selector de etiquetas', () => {
  it('sin texto: todas las no adjuntas, ninguna resaltada hasta usar las flechas', () => {
    const r = tagOptions([casas, trabajo], new Set(['2']), '')
    expect(r.items).toEqual([{ kind: 'tag', tag: casas }])
    expect(r.active).toBe(-1)
    expect(r.attachedMatch).toBe(false)
  })

  it('texto que es prefijo de otra: resalta "Crear" (Enter crea lo escrito)', () => {
    const r = tagOptions([casas, trabajo], new Set(), 'casa')
    expect(r.items).toEqual([{ kind: 'tag', tag: casas }, { kind: 'create', name: 'casa' }])
    expect(r.active).toBe(1)
  })

  it('coincidencia exacta sin importar mayúsculas: resalta esa y no ofrece crear', () => {
    const r = tagOptions([casas, trabajo], new Set(), ' CASAS ')
    expect(r.items).toEqual([{ kind: 'tag', tag: casas }])
    expect(r.active).toBe(0)
  })

  it('si la nota ya la tiene: lo avisa y no ofrece crear', () => {
    const r = tagOptions([casas], new Set(['1']), 'casas')
    expect(r.items).toEqual([])
    expect(r.attachedMatch).toBe(true)
    expect(r.active).toBe(-1)
  })
})
