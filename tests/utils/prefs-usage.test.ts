import { describe, it, expect, beforeEach } from 'vitest'
import { pickCaptureNotebook, weekDayLabels, editorWidthClass, rememberLastNote, lastNoteId } from '@/lib/prefs/usage'
import type { Notebook } from '@/types'

const nb = (id: string) => ({ id, user_id: 'local', name: id, description: null, created_at: '', updated_at: '' }) as Notebook
const notebooks = [nb('a'), nb('b'), nb('c')]

describe('preferencias de uso', () => {
  beforeEach(() => localStorage.clear())

  it('la libreta por defecto gana a la última usada', () => {
    expect(pickCaptureNotebook(notebooks, 'c', 'b')?.id).toBe('c')
  })

  it('sin libreta por defecto (o borrada) usa la última, y si no la primera', () => {
    expect(pickCaptureNotebook(notebooks, null, 'b')?.id).toBe('b')
    expect(pickCaptureNotebook(notebooks, 'borrada', null)?.id).toBe('a')
    expect(pickCaptureNotebook([], 'c', 'b')).toBeNull()
  })

  it('los días de la semana empiezan en lunes o en domingo', () => {
    expect(weekDayLabels(1)).toEqual(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'])
    expect(weekDayLabels(0)).toEqual(['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'])
  })

  it('el ancho del editor nunca supera max-w-3xl', () => {
    expect(editorWidthClass(false, 'normal')).toBe('max-w-3xl')
    expect(editorWidthClass(false, 'estrecho')).toBe('max-w-2xl')
    expect(editorWidthClass(true, 'normal')).toBe('max-w-2xl')
  })

  it('recuerda la última nota abierta', () => {
    expect(lastNoteId()).toBeNull()
    rememberLastNote('n9')
    expect(lastNoteId()).toBe('n9')
  })
})
