import { json, type Handler } from './common'
import { summarize } from './handlers/summarize'
import { improve } from './handlers/improve'
import { chat } from './handlers/chat'
import { suggestTags } from './handlers/suggest-tags'
import { transform } from './handlers/transform'
import { assistant } from './handlers/assistant'
import { importNotes } from './handlers/import'

/**
 * Sustituto de las antiguas rutas /api/* (no hay servidor en la app de
 * escritorio). Mantiene la misma interfaz Request → Response para que los
 * componentes solo cambien `fetch` por `localFetch`.
 */
const ROUTES: Record<string, Handler> = {
  '/api/ai/summarize': summarize,
  '/api/ai/improve': improve,
  '/api/ai/chat': chat,
  '/api/ai/suggest-tags': suggestTags,
  '/api/ai/transform': transform,
  '/api/ai/assistant': assistant,
  '/api/import': importNotes,
}

export async function localFetch(path: string, init?: RequestInit): Promise<Response> {
  const handler = ROUTES[path]
  if (!handler) return json({ error: 'Ruta no encontrada' }, 404)
  return handler(new Request(`http://local${path}`, { method: 'POST', ...init }))
}
