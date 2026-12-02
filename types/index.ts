export interface Notebook {
  id: string
  user_id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
}

export interface Note {
  id: string
  user_id: string
  notebook_id: string | null
  title: string
  content: Record<string, unknown>
  is_favorite: boolean
  is_trashed: boolean
  is_pinned?: boolean
  emoji?: string | null
  cover_url?: string | null
  cover_gradient?: string | null
  color?: string | null
  // Tipografía POR NOTA (Phase 17 id:61). null = hereda el default global de
  // user_profiles. note_font_family es una clave de EditorFontKey (sans/serif/...).
  note_font_family?: string | null
  note_font_size?: number | null
  note_line_height?: number | null
  created_at: string
  updated_at: string
}

export interface Tag {
  id: string
  user_id: string
  name: string
  created_at: string
}

export interface NoteTag {
  note_id: string
  tag_id: string
}

export interface TagWithCount {
  id: string
  name: string
  note_count: number
  created_at: string
}

export interface Task {
  id: string
  user_id: string
  note_id: string | null
  title: string
  description: string | null
  due_date: string | null
  start_time: string | null
  end_time: string | null
  reminder_at: string | null
  priority: 'low' | 'medium' | 'high'
  is_flagged: boolean
  is_completed: boolean
  completed_at: string | null
  created_at: string
  reminder_7days_sent: boolean
  reminder_1day_sent: boolean
}

export interface Attachment {
  id: string
  user_id: string
  note_id: string | null
  file_name: string
  file_type: string | null
  file_size: number | null
  storage_path: string
  created_at: string
}

export interface NoteVersion {
  id: string
  note_id: string
  user_id: string
  title: string
  content: Record<string, unknown>
  version_number: number
  created_at: string
}

export interface Template {
  id: string
  user_id: string | null
  name: string
  description: string | null
  content: Record<string, unknown>
  category: string | null
  is_builtin: boolean
  created_at: string
  updated_at: string
}

export interface UserProfile {
  id: string
  display_name: string | null
  avatar_url: string | null
  bio: string | null
  theme: 'dark' | 'light' | 'system'
  language: string
  timezone: string
  email_notifications: boolean
  onboarding_completed: boolean
  // Tipografía configurable del editor (Phase 17 id:61). Migración aplicada:
  // editor_font_family text DEFAULT 'sans', editor_font_size int DEFAULT 16,
  // editor_line_height numeric DEFAULT 1.7.
  editor_font_family: string | null
  editor_font_size: number | null
  editor_line_height: number | null
  // Preferencias locales (pulido 2026-12): todas con default en lib/db/settings.ts.
  accent?: 'vino' | 'azul' | 'verde' | 'ambar' | 'grafito'
  ui_size?: 'compacto' | 'normal' | 'amplio'
  motion?: 'normal' | 'reducido'
  editor_spellcheck?: boolean
  editor_width?: 'estrecho' | 'normal'
  start_view?: 'home' | 'last-note'
  default_notebook_id?: string | null
  week_starts_on?: 0 | 1
  remind_7d?: boolean
  remind_1d?: boolean
  native_notifications?: boolean
  close_to_tray?: boolean
  created_at: string
  updated_at: string
}

export type NotificationType = 'task_reminder'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string | null
  data: Record<string, unknown> | null
  is_read: boolean
  created_at: string
}
