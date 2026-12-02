import { tagKey } from '@/lib/db/tags'
import type { Tag } from '@/types'

export type TagOption = { kind: 'tag'; tag: Tag } | { kind: 'create'; name: string }

/**
 * Opciones del selector de etiquetas de una nota.
 * - `active`: la que elige Enter (-1: ninguna). La coincidencia exacta gana; si no la hay y se
 *   escribió algo, gana "Crear" (escribir "casa" con "casas" existente crea "casa").
 * - `attachedMatch`: lo escrito ya es una etiqueta de esta nota.
 */
export function tagOptions(
  all: Tag[],
  attachedIds: Set<string>,
  query: string
): { items: TagOption[]; active: number; attachedMatch: boolean } {
  const q = tagKey(query)
  const exact = q ? all.find((t) => tagKey(t.name) === q) : undefined
  const attachedMatch = !!exact && attachedIds.has(exact.id)

  const items: TagOption[] = all
    .filter((t) => !attachedIds.has(t.id) && tagKey(t.name).includes(q))
    .map((tag) => ({ kind: 'tag', tag }))
  if (q && !exact) items.push({ kind: 'create', name: query.trim() })

  // Sin texto, o si lo escrito ya está en la nota, Enter no elige nada (las flechas sí).
  let active = -1
  if (exact && !attachedMatch) active = items.findIndex((o) => o.kind === 'tag' && o.tag.id === exact.id)
  else if (q && !exact) active = items.length - 1
  return { items, active, attachedMatch }
}
