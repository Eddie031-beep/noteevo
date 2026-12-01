import { getGroq, AI_MODEL, NO_EMOJI } from '@/lib/ai/groq'
import { aiError, json, textStream } from '../common'

export async function improve(req: Request): Promise<Response> {
  try {
    const { text } = await req.json()
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return json({ error: 'No hay texto para mejorar' }, 400)
    }
    const groq = await getGroq()
    const stream = await groq.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 1024,
      stream: true,
      messages: [{ role: 'system', content: NO_EMOJI },
        {
          role: 'user',
          content: `Mejora el siguiente texto: claridad, fluidez y estilo. Devuelve SOLO el texto mejorado, sin explicaciones ni comillas:\n\n${text}`,
        },
      ],
    })
    return textStream(stream)
  } catch (err) {
    return aiError(err, 'Error al mejorar el texto')
  }
}
