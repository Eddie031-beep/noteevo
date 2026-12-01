import { markdownToTipTap, htmlToTipTap } from '@/lib/utils/tiptap'
import { getDb } from '@/lib/db/driver'
import { createNote, updateNote } from '@/lib/db/notes'
import { json } from '../common'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB por archivo

interface ParsedNote {
  title: string
  content: Record<string, unknown>
}

function extractTitleFromMarkdown(md: string): string {
  const m = md.match(/^#\s+(.+)$/m)
  return m ? m[1].trim() : ''
}

function parseEnex(xml: string): ParsedNote[] {
  const notes: ParsedNote[] = []
  const noteRe = /<note>([\s\S]*?)<\/note>/g
  let match: RegExpExecArray | null
  while ((match = noteRe.exec(xml)) !== null) {
    const noteXml = match[1]
    const titleM = noteXml.match(/<title>([\s\S]*?)<\/title>/)
    const cdataM = noteXml.match(/<content><!\[CDATA\[([\s\S]*?)\]\]><\/content>/)
    const rawTitle = titleM ? titleM[1].trim() : 'Sin título'
    const title = rawTitle
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    const enml = cdataM ? cdataM[1] : ''
    const enNoteM = enml.match(/<en-note[^>]*>([\s\S]*?)<\/en-note>/i)
    const enNoteBody = enNoteM ? enNoteM[1] : enml
    notes.push({ title, content: htmlToTipTap(enNoteBody) })
  }
  return notes
}

async function insertNote(notebookId: string, note: ParsedNote): Promise<{ id: string; title: string }> {
  const created = await createNote(notebookId, note.title)
  await updateNote(created.id, { content: note.content })
  return { id: created.id, title: created.title }
}

export async function importNotes(req: Request): Promise<Response> {
  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return json({ error: 'Formato de solicitud inválido' }, 400)
  }

  const notebookId = formData.get('notebookId') as string | null
  const files = formData.getAll('files') as File[]
  if (!notebookId || !files.length) {
    return json({ error: 'Faltan parámetros (notebookId o files)' }, 400)
  }

  const db = await getDb()
  const [exists] = await db.select('SELECT id FROM notebooks WHERE id = ?', [notebookId])
  if (!exists) return json({ error: 'Libreta no válida' }, 403)

  const created: { id: string; title: string }[] = []
  const failed: string[] = []

  for (const file of files) {
    if (file.size > MAX_FILE_SIZE) {
      failed.push(`${file.name} (demasiado grande)`)
      continue
    }
    const name = file.name.toLowerCase()
    if (!name.endsWith('.md') && !name.endsWith('.enex')) {
      failed.push(`${file.name} (formato no soportado)`)
      continue
    }
    try {
      const text = await file.text()
      if (name.endsWith('.md')) {
        const title = extractTitleFromMarkdown(text) || file.name.replace(/\.md$/i, '')
        created.push(await insertNote(notebookId, { title, content: markdownToTipTap(text) }))
      } else {
        const notes = parseEnex(text)
        if (!notes.length) {
          failed.push(`${file.name} (sin notas)`)
          continue
        }
        for (const note of notes) {
          try {
            created.push(await insertNote(notebookId, note))
          } catch {
            failed.push(note.title)
          }
        }
      }
    } catch {
      failed.push(file.name)
    }
  }

  return json({ imported: created.length, notes: created, failed })
}
