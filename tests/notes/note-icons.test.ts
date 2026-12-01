import { describe, it, expect } from 'vitest'
import { NOTE_ICONS, parseNoteIcon, toNoteIconValue } from '@/lib/note-icons'

describe('iconos de línea para notas', () => {
  it('32 iconos con claves únicas', () => {
    expect(NOTE_ICONS).toHaveLength(32)
    expect(new Set(NOTE_ICONS.map((i) => i.key)).size).toBe(32)
  })

  it('lee el valor guardado y descarta emojis o claves desconocidas', () => {
    expect(parseNoteIcon('lucide:lightbulb')?.label).toBe('Idea')
    expect(parseNoteIcon('💡')).toBeNull()
    expect(parseNoteIcon('lucide:no-existe')).toBeNull()
    expect(parseNoteIcon(null)).toBeNull()
    expect(parseNoteIcon('')).toBeNull()
  })

  it('genera el valor a guardar', () => {
    expect(toNoteIconValue('star')).toBe('lucide:star')
  })
})
