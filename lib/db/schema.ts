import type { SqlDriver } from './driver'

/**
 * Migraciones versionadas con PRAGMA user_version. NUNCA editar una migración
 * ya publicada: añadir una nueva al final. Cada sentencia termina en `;` + salto
 * de línea (se ejecutan una a una: el plugin SQL de Tauri no acepta lotes).
 * Sin transacciones explícitas: el plugin de Tauri usa un pool de conexiones;
 * por eso todo es `IF NOT EXISTS` y reintentable.
 */
export const MIGRATIONS: string[] = [
  // 1 — modelo local (equivalente al esquema Supabase sin RLS ni Spaces)
  `
  CREATE TABLE IF NOT EXISTS notebooks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    name TEXT NOT NULL,
    description TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    notebook_id TEXT REFERENCES notebooks(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Sin título',
    content TEXT NOT NULL DEFAULT '{}',
    content_text TEXT NOT NULL DEFAULT '',
    is_favorite INTEGER NOT NULL DEFAULT 0,
    is_trashed INTEGER NOT NULL DEFAULT 0,
    is_pinned INTEGER NOT NULL DEFAULT 0,
    emoji TEXT,
    cover_url TEXT,
    cover_gradient TEXT,
    color TEXT,
    note_font_family TEXT,
    note_font_size INTEGER,
    note_line_height REAL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notes_notebook ON notes(notebook_id);
  CREATE INDEX IF NOT EXISTS idx_notes_updated ON notes(updated_at);
  CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS note_tags (
    note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (note_id, tag_id)
  );
  CREATE INDEX IF NOT EXISTS idx_note_tags_tag ON note_tags(tag_id);
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    note_id TEXT REFERENCES notes(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    due_date TEXT,
    start_time TEXT,
    end_time TEXT,
    reminder_at TEXT,
    priority TEXT NOT NULL DEFAULT 'medium',
    is_flagged INTEGER NOT NULL DEFAULT 0,
    is_completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    created_at TEXT NOT NULL,
    reminder_7days_sent INTEGER NOT NULL DEFAULT 0,
    reminder_1day_sent INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
  CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    note_id TEXT REFERENCES notes(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_type TEXT,
    file_size INTEGER,
    storage_path TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS note_versions (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL DEFAULT 'local',
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '{}',
    version_number INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    user_id TEXT DEFAULT 'local',
    name TEXT NOT NULL,
    description TEXT,
    content TEXT NOT NULL DEFAULT '{}',
    category TEXT,
    is_builtin INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS note_links (
    source_note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    target_note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
    PRIMARY KEY (source_note_id, target_note_id)
  );
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'local',
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    data TEXT,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  `,
  // 2 — archivos del modo navegador (dev/E2E); vacía en la app instalada
  `
  CREATE TABLE IF NOT EXISTS blobs (
    path TEXT PRIMARY KEY,
    mime TEXT,
    data TEXT NOT NULL
  );
  `,
]

export const SCHEMA_VERSION = MIGRATIONS.length

function statements(migration: string): string[] {
  return migration
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

/** Aplica las migraciones pendientes y devuelve la versión final. */
export async function migrate(db: SqlDriver): Promise<number> {
  const [row] = await db.select<{ user_version: number }>('PRAGMA user_version')
  let version = Number(row?.user_version ?? 0)
  while (version < MIGRATIONS.length) {
    for (const sql of statements(MIGRATIONS[version])) {
      await db.execute(sql)
    }
    version += 1
    await db.execute(`PRAGMA user_version = ${version}`)
  }
  return version
}
