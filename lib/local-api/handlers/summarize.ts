import { getGroq, AI_MODEL, NO_EMOJI } from '@/lib/ai/groq'
import { aiError, json } from '../common'

export async function summarize(req: Request): Promise<Response> {
  try {
    const { content } = await req.json()
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return json({ success: false, error: 'La nota no tiene contenido para resumir' }, 400)
    }
    const groq = await getGroq()
    const completion = await groq.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 512,
      messages: [{ role: 'system', content: NO_EMOJI },
        {
          role: 'user',
          content: `Resume el siguiente contenido de nota de forma concisa en español, en 3-4 oraciones máximo. Devuelve solo el resumen, sin introducción ni formato extra:\n\n${content}`,
        },
      ],
    })
    const summary = completion.choices[0]?.message?.content ?? ''
    return json({ success: true, data: { summary } })
  } catch (err) {
    return aiError(err, 'Error al generar el resumen', true)
  }
}
