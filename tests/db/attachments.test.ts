// @vitest-environment node
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createTestDb } from '../helpers/test-db'
import { setDbForTests } from '@/lib/db/driver'
import { setFileStoreForTests, type FileStore } from '@/lib/db/files'
import { createNotebook, deleteNotebook } from '@/lib/db/notebooks'
import { createNote, permanentlyDeleteNote } from '@/lib/db/notes'
import {
  uploadAttachment, getAttachments, getAllAttachments, getAttachmentUrl, deleteAttachment,
} from '@/lib/db/attachments'
import { uploadNoteCover, uploadNoteImage } from '@/lib/db/storage'

let removed: string[]
let saved: string[]

const fakeStore: FileStore = {
  async save(file, folder) {
    const path = `${folder}/${saved.length}-${file.name}`
    saved.push(path)
    return { path, url: `fake://${path}` }
  },
  urlFor: (path) => `fake://${path}`,
  async remove(path) { removed.push(path) },
}

beforeEach(async () => {
  removed = []
  saved = []
  await createTestDb()
  setFileStoreForTests(fakeStore)
})
afterEach(() => {
  setDbForTests(null)
  setFileStoreForTests(null)
})

const file = (name: string, size = 10, type = 'text/plain') =>
  new File([new Uint8Array(size)], name, { type })

describe('adjuntos e imágenes locales', () => {
  it('sube un adjunto, registra la fila y resuelve la URL', async () => {
    const nb = await createNotebook('X')
    const n = await createNote(nb.id, 'Con adjunto')
    const progress: number[] = []
    const a = await uploadAttachment(n.id, file('doc.txt', 42), (p) => progress.push(p))
    expect(progress.at(-1)).toBe(100)
    expect(a.file_size).toBe(42)
    expect(getAttachmentUrl(a.storage_path)).toBe(`fake://${a.storage_path}`)
    expect((await getAttachments(n.id)).map((x) => x.id)).toEqual([a.id])
    expect((await getAllAttachments())[0].notes).toEqual({ title: 'Con adjunto' })
    await deleteAttachment(a.id, a.storage_path)
    expect(removed).toEqual([a.storage_path])
    expect(await getAttachments(n.id)).toHaveLength(0)
  })

  it('rechaza portadas de más de 5MB', async () => {
    await expect(uploadNoteCover(file('big.png', 6 * 1024 * 1024, 'image/png'), 'n1'))
      .rejects.toThrow('La imagen supera el tamaño máximo de 5MB')
  })

  it('imágenes y portadas devuelven la URL del FileStore', async () => {
    expect(await uploadNoteImage(file('a.png', 10, 'image/png'))).toMatch(/^fake:\/\/images\//)
    expect(await uploadNoteCover(file('c.png', 10, 'image/png'), 'n1')).toMatch(/^fake:\/\/covers\//)
  })

  it('borrar una nota o su libreta elimina los archivos de sus adjuntos', async () => {
    const nb = await createNotebook('X')
    const n1 = await createNote(nb.id)
    const a1 = await uploadAttachment(n1.id, file('1.txt'), () => {})
    await permanentlyDeleteNote(n1.id)
    expect(removed).toEqual([a1.storage_path])

    const n2 = await createNote(nb.id)
    const a2 = await uploadAttachment(n2.id, file('2.txt'), () => {})
    await deleteNotebook(nb.id)
    expect(removed).toEqual([a1.storage_path, a2.storage_path])
  })
})
