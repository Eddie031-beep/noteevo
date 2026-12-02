import { getDb } from './driver'
import { json, now, LOCAL_USER_ID } from './rows'
import type { UserProfile } from '@/types'

/**
 * Preferencias locales. Reemplaza a la tabla user_profiles: se guardan como
 * JSON bajo la clave `profile` de la tabla settings. Mantiene la forma de
 * UserProfile para no tocar los componentes que la consumen.
 */
const PROFILE_KEY = 'profile'

function defaults(): UserProfile {
  const ts = now()
  return {
    id: LOCAL_USER_ID,
    display_name: null,
    avatar_url: null,
    bio: null,
    theme: 'dark',
    language: 'es',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    email_notifications: false,
    onboarding_completed: false,
    editor_font_family: 'sans',
    editor_font_size: 16,
    editor_line_height: 1.7,
    accent: 'vino',
    ui_size: 'normal',
    motion: 'normal',
    editor_spellcheck: true,
    editor_width: 'normal',
    start_view: 'home',
    default_notebook_id: null,
    week_starts_on: 1,
    remind_7d: true,
    remind_1d: true,
    native_notifications: true,
    close_to_tray: true,
    created_at: ts,
    updated_at: ts,
  }
}

export async function getProfile(): Promise<UserProfile> {
  const db = await getDb()
  const [row] = await db.select<{ value: string }>('SELECT value FROM settings WHERE key = ?', [PROFILE_KEY])
  return { ...defaults(), ...json<Partial<UserProfile>>(row?.value, {}) }
}

export async function updateProfile(
  updates: Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>
): Promise<UserProfile> {
  const merged: UserProfile = { ...(await getProfile()), ...updates, updated_at: now() }
  const db = await getDb()
  await db.execute(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [PROFILE_KEY, JSON.stringify(merged)]
  )
  return merged
}
