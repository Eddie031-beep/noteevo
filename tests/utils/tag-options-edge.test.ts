// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { tagOptions } from '@/lib/tags/options'
import type { Tag } from '@/types'

const tag = (id: string, name: string): Tag => ({ id, name, user_id: 'local', created_at: '' })

describe('opciones del selector: casos límite', () => {
  it('si lo escrito ya está en la nota, Enter no elige otra etiqueta parecida', () => {
    const casa = tag('3', 'casa')
    const casas = tag('1', 'casas')
    const r = tagOptions([casa, casas], new Set(['3']), 'casa')
    expect(r.attachedMatch).toBe(true)
    expect(r.items).toEqual([{ kind: 'tag', tag: casas }])
    expect(r.active).toBe(-1)
  })

  it('sin texto Enter no elige nada (no añade una al azar tras crear)', () => {
    const r = tagOptions([tag('1', 'casas')], new Set(), '   ')
    expect(r.active).toBe(-1)
  })
})
