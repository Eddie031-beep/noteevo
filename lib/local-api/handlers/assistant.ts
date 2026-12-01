import type Groq from 'groq-sdk'
import { getGroq, AI_MODEL, NO_EMOJI } from '@/lib/ai/groq'
import { aiError, json, textStream } from '../common'

export async function assistant(req: Request): Promise<Response> {
  try {
    const { context, messages } = (await req.json()) as {
      context?: unknown
      messages?: unknown
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      return json({ error: 'Datos inválidos' }, 400)
    }
    const contextText =
      typeof context === 'string' && context.trim().length > 0
        ? context.trim().slice(0, 8000)
        : null
    const groq = await getGroq()
    const chatHistory: Groq.Chat.Completions.ChatCompletionMessageParam[] = (
      messages as Array<{ role: string; content: string }>
    )
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) =>
        m.role === 'user'
          ? { role: 'user' as const, content: m.content }
          : { role: 'assistant' as const, content: m.content }
      )
    const systemPrompt = contextText
      ? `Eres el asistente IA de NoteEvo, una app de notas. Ayudas al usuario a pensar, resumir, organizar y planificar a partir de sus notas. Responde siempre en español, de forma clara y útil. A continuación tienes el contexto de las notas del usuario; úsalo cuando sea relevante y, si la respuesta no está en el contexto, dilo con honestidad.\n\n--- CONTEXTO DE NOTAS ---\n${contextText}\n--- FIN DEL CONTEXTO ---`
      : `Eres el asistente IA de NoteEvo, una app de notas. Ayudas al usuario a pensar, redactar, resumir y organizar ideas. Responde siempre en español, de forma clara y útil.`
    const stream = await groq.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 1024,
      stream: true,
      messages: [{ role: 'system', content: NO_EMOJI },{ role: 'system', content: systemPrompt }, ...chatHistory],
    })
    return textStream(stream)
  } catch (err) {
    return aiError(err, 'Error al procesar el mensaje')
  }
}
