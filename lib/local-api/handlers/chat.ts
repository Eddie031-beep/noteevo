import type Groq from 'groq-sdk'
import { getGroq, AI_MODEL, NO_EMOJI } from '@/lib/ai/groq'
import { aiError, json, textStream } from '../common'

export async function chat(req: Request): Promise<Response> {
  try {
    const { noteContent, messages } = (await req.json()) as {
      noteContent?: unknown
      messages?: unknown
    }
    if (!noteContent || typeof noteContent !== 'string' || !Array.isArray(messages)) {
      return json({ error: 'Datos inválidos' }, 400)
    }
    const groq = await getGroq()
    const chatHistory: Groq.Chat.Completions.ChatCompletionMessageParam[] = (
      messages as Array<{ role: string; content: string }>
    )
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .map((m) =>
        m.role === 'user'
          ? { role: 'user' as const, content: m.content }
          : { role: 'assistant' as const, content: m.content }
      )
    const stream = await groq.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 1024,
      stream: true,
      messages: [{ role: 'system', content: NO_EMOJI },
        {
          role: 'system',
          content: `Eres un asistente que responde preguntas sobre el contenido de una nota. Responde siempre en español, de forma concisa y útil. Solo usa la información de la nota para responder — si algo no está en la nota, dilo claramente.\n\nContenido de la nota:\n\n${noteContent}`,
        },
        ...chatHistory,
      ],
    })
    return textStream(stream)
  } catch (err) {
    return aiError(err, 'Error al procesar el mensaje')
  }
}
