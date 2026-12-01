import { getGroq, AI_MODEL, NO_EMOJI } from '@/lib/ai/groq'
import { aiError, json } from '../common'

export async function suggestTags(req: Request): Promise<Response> {
  try {
    const { content } = await req.json()
    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return json({ success: false, error: 'La nota no tiene contenido para analizar' }, 400)
    }
    const groq = await getGroq()
    const completion = await groq.chat.completions.create({
      model: AI_MODEL,
      max_tokens: 100,
      messages: [{ role: 'system', content: NO_EMOJI },
        {
          role: 'user',
          content: `Analiza el siguiente texto y sugiere entre 3 y 5 etiquetas (tags) muy cortas y relevantes en español. Devuelve SOLO un array JSON con las etiquetas, sin explicaciones ni texto adicional. Ejemplo: ["trabajo","reunión","pendiente"]\n\nTexto:\n${content.slice(0, 2000)}`,
        },
      ],
    })
    const raw = completion.choices[0]?.message?.content?.trim() ?? '[]'
    let tags: string[] = []
    try {
      const cleaned = raw.replace(/```json|```/g, '').trim()
      const parsed: unknown = JSON.parse(cleaned)
      if (Array.isArray(parsed)) {
        tags = parsed
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.toLowerCase().trim())
          .filter((t) => t.length > 0)
          .slice(0, 5)
      }
    } catch {
      return json({ success: false, error: 'No se pudieron interpretar los tags sugeridos' }, 500)
    }
    return json({ success: true, data: { tags } })
  } catch (err) {
    return aiError(err, 'Error al sugerir etiquetas', true)
  }
}
