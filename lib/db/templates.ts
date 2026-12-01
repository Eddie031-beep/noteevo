import { getDb } from './driver'
import { bool, json, newId, now } from './rows'
import type { Template } from '@/types'
import { BUILTIN_TEMPLATES } from '@/lib/templates/builtin-templates'

function toTemplate(r: Record<string, unknown>): Template {
  return {
    id: String(r.id),
    user_id: (r.user_id as string | null) ?? null,
    name: String(r.name),
    description: (r.description as string | null) ?? null,
    content: json<Record<string, unknown>>(r.content, {}),
    category: (r.category as string | null) ?? null,
    is_builtin: bool(r.is_builtin),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }
}

export async function getTemplates(): Promise<Template[]> {
  const db = await getDb()
  const rows = await db.select<Record<string, unknown>>(
    'SELECT * FROM templates WHERE is_builtin = 0 ORDER BY created_at DESC'
  )
  const builtin = BUILTIN_TEMPLATES.map((t) => ({
    ...t,
    user_id: null,
    created_at: '',
    updated_at: '',
  })) as Template[]
  return [...builtin, ...rows.map(toTemplate)]
}

export async function createTemplate(
  name: string,
  content: Record<string, unknown>,
  opts: { description?: string; category?: string } = {}
): Promise<Template> {
  const db = await getDb()
  const id = newId()
  const ts = now()
  await db.execute(
    `INSERT INTO templates (id, name, description, content, category, is_builtin, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
    [id, name.trim(), opts.description ?? null, JSON.stringify(content), opts.category ?? 'personal', ts, ts]
  )
  const [row] = await db.select<Record<string, unknown>>('SELECT * FROM templates WHERE id = ?', [id])
  return toTemplate(row)
}

export async function updateTemplate(
  id: string,
  updates: Partial<Pick<Template, 'name' | 'description' | 'category' | 'content'>>
): Promise<void> {
  const fields: Record<string, unknown> = {}
  if ('name' in updates) fields.name = updates.name
  if ('description' in updates) fields.description = updates.description ?? null
  if ('category' in updates) fields.category = updates.category ?? null
  if ('content' in updates) fields.content = JSON.stringify(updates.content ?? {})
  fields.updated_at = now()
  const keys = Object.keys(fields)
  const db = await getDb()
  await db.execute(
    `UPDATE templates SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ? AND is_builtin = 0`,
    [...keys.map((k) => fields[k]), id]
  )
}

export async function deleteTemplate(id: string): Promise<void> {
  const db = await getDb()
  await db.execute('DELETE FROM templates WHERE id = ? AND is_builtin = 0', [id])
}
