import { isTauri } from '@/lib/db/driver'

/**
 * Clave de Groq del usuario. En la app de escritorio se guarda en el
 * Administrador de credenciales de Windows (comandos Rust secret_*); en el
 * navegador (solo desarrollo) en localStorage.
 */
const SECRET_KEY = 'groq_api_key'
const LS_KEY = 'noteevo-groq-key'

async function invoke<T>(cmd: string, args: Record<string, unknown>): Promise<T> {
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core')
  return tauriInvoke<T>(cmd, args)
}

export async function getApiKey(): Promise<string | null> {
  if (isTauri()) return (await invoke<string | null>('secret_get', { key: SECRET_KEY })) || null
  try {
    return localStorage.getItem(LS_KEY) || null
  } catch {
    return null
  }
}

export async function setApiKey(key: string): Promise<void> {
  const value = key.trim()
  if (!value) throw new Error('La clave no puede estar vacía')
  if (isTauri()) {
    await invoke('secret_set', { key: SECRET_KEY, value })
    return
  }
  localStorage.setItem(LS_KEY, value)
}

export async function clearApiKey(): Promise<void> {
  if (isTauri()) {
    await invoke('secret_delete', { key: SECRET_KEY })
    return
  }
  localStorage.removeItem(LS_KEY)
}
