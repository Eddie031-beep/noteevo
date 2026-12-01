import Groq from 'groq-sdk'
import { isTauri } from '@/lib/db/driver'
import { getApiKey } from './api-key'

export const AI_MODEL = 'llama-3.3-70b-versatile'

export class AiKeyMissingError extends Error {
  constructor() {
    super('Configura tu clave de Groq en Ajustes para usar la IA')
    this.name = 'AiKeyMissingError'
  }
}

/** Cliente Groq con la clave del usuario. En Tauri usa el fetch nativo (sin CORS). */
export async function getGroq(): Promise<Groq> {
  const apiKey = await getApiKey()
  if (!apiKey) throw new AiKeyMissingError()
  let customFetch: typeof fetch | undefined
  if (isTauri()) {
    const { fetch: tauriFetch } = await import('@tauri-apps/plugin-http')
    customFetch = tauriFetch as typeof fetch
  }
  return new Groq({
    apiKey,
    dangerouslyAllowBrowser: true,
    ...(customFetch ? { fetch: customFetch } : {}),
  })
}

/** Phase 20: la IA tampoco debe devolver emojis. */
export const NO_EMOJI = 'No uses emojis.'
