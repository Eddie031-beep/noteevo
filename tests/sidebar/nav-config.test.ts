import { describe, it, expect } from 'vitest'
import { PRIMARY_NAV, ORGANIZE_NAV } from '@/components/sidebar/nav-config'

describe('grupos del panel "Calma"', () => {
  it('grupo principal en orden', () => {
    expect(PRIMARY_NAV.map((i) => i.label)).toEqual(['Inicio', 'Notas', 'Favoritos', 'Tareas'])
  })

  it('"Organizar" con lo secundario', () => {
    expect(ORGANIZE_NAV.map((i) => i.label)).toEqual([
      'Etiquetas', 'Calendario', 'Asistente IA', 'Archivos', 'Plantillas', 'Búsqueda avanzada', 'Papelera',
    ])
  })

  it('ninguna vista aparece dos veces', () => {
    const views = [...PRIMARY_NAV, ...ORGANIZE_NAV].map((i) => i.view)
    expect(new Set(views).size).toBe(views.length)
  })
})
