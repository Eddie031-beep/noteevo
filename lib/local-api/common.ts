import { AiKeyMissingError } from '@/lib/ai/groq'

export type Handler = (req: Request) => Promise<Response>

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Traduce errores de IA a respuestas en español.
 * `withSuccess` replica la forma { success: false, error } de los endpoints
 * que ya la usaban (summarize, suggest-tags).
 */
export function aiError(err: unknown, fallback: string, withSuccess = false): Response {
  const shape = (error: string) => (withSuccess ? { success: false, error } : { error })
  if (err instanceof AiKeyMissingError) return json(shape(err.message), 400)
  const status = (err as { status?: number } | null)?.status
  if (status === 401) return json(shape('Tu clave de Groq no es válida. Revísala en Ajustes'), 401)
  if (status === 429) return json(shape('Groq alcanzó el límite de uso de tu clave. Inténtalo más tarde'), 429)
  const name = (err as { name?: string } | null)?.name ?? ''
  if (name === 'APIConnectionError' || name === 'APIConnectionTimeoutError' || err instanceof TypeError) {
    return json(shape('No hay conexión con el servicio de IA'), 503)
  }
  return json(shape(fallback), 500)
}

type DeltaChunk = { choices: Array<{ delta?: { content?: string | null } }> }

/** Convierte un stream de Groq en un Response de texto plano. */
export function textStream(stream: AsyncIterable<DeltaChunk>): Response {
  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content ?? ''
          if (delta) controller.enqueue(encoder.encode(delta))
        }
        controller.close()
      } catch (err) {
        // Un corte a mitad de la respuesta debe llegar como error, no como texto truncado.
        controller.error(err)
      }
    },
  })
  return new Response(readable, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
