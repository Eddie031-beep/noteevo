// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { createNotebook } from '@/lib/db/notebooks'
import { getNotesByNotebook } from '@/lib/db/notes'

const groqMock = vi.hoisted(() => ({ client: null as unknown }))

vi.mock('@/lib/ai/groq', async () => {
  const actual = await vi.importActual<typeof import('@/lib/ai/groq')>('@/lib/ai/groq')
  return {
    ...actual,
    getGroq: async () => {
      if (!groqMock.client) throw new actual.AiKeyMissingError()
      return groqMock.client
    },
  }
})

import { localFetch } from '@/lib/local-api'

function fakeGroq(impl: () => unknown) {
  return { chat: { completions: { create: vi.fn(impl) } } }
}

const post = (path: string, body: unknown) =>
  localFetch(path, { method: 'POST', body: JSON.stringify(body) })

beforeEach(async () => {
  groqMock.client = null
  await createTestDb()
})
afterEach(() => setDbForTests(null))

describe('handlers locales de IA', () => {
  it('sin clave responde 400 con el mensaje de Ajustes', async () => {
    const res = await post('/api/ai/summarize', { content: 'x' })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({
      success: false,
      error: 'Configura tu clave de Groq en Ajustes para usar la IA',
    })
  })

  it('resume con la respuesta del modelo', async () => {
    groqMock.client = fakeGroq(async () => ({
      choices: [{ message: { content: 'Resumen' } }],
      usage: { total_tokens: 3 },
    }))
    const client = groqMock.client as ReturnType<typeof fakeGroq>
    const res = await post('/api/ai/summarize', { content: 'texto largo' })
    expect(await res.json()).toEqual({ success: true, data: { summary: 'Resumen' } })
    const sent = JSON.stringify(client.chat.completions.create.mock.calls[0][0])
    expect(sent).toContain('No uses emojis.')
  })

  it('clave inválida (401) produce un mensaje claro', async () => {
    groqMock.client = fakeGroq(async () => {
      throw Object.assign(new Error('unauthorized'), { status: 401 })
    })
    const res = await post('/api/ai/improve', { text: 'hola' })
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Tu clave de Groq no es válida. Revísala en Ajustes' })
  })

  it('transmite el stream de improve como texto', async () => {
    groqMock.client = fakeGroq(async () => (async function* () {
      yield { choices: [{ delta: { content: 'Hola ' } }] }
      yield { choices: [{ delta: { content: 'mundo' } }] }
    })())
    const res = await post('/api/ai/improve', { text: 'hola' })
    expect(await res.text()).toBe('Hola mundo')
  })

  it('una ruta desconocida responde 404', async () => {
    const res = await localFetch('/api/nope')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Ruta no encontrada' })
  })
})

describe('handler local de importación', () => {
  it('importa un Markdown en la libreta indicada', async () => {
    const nb = await createNotebook('Destino')
    const fd = new FormData()
    fd.append('notebookId', nb.id)
    fd.append('files', new File(['# Mi nota\n\nHola'], 'nota.md', { type: 'text/markdown' }))
    const res = await localFetch('/api/import', { method: 'POST', body: fd })
    const json = await res.json()
    expect(json.imported).toBe(1)
    const [note] = await getNotesByNotebook(nb.id)
    expect(note.title).toBe('Mi nota')
  })

  it('rechaza una libreta inexistente', async () => {
    const fd = new FormData()
    fd.append('notebookId', 'no-existe')
    fd.append('files', new File(['x'], 'a.md'))
    const res = await localFetch('/api/import', { method: 'POST', body: fd })
    expect(res.status).toBe(403)
  })
})
