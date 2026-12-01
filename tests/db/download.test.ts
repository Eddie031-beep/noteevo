// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest'

const saved = vi.hoisted(() => ({ calls: [] as Array<{ name: string; bytes: number[] }> }))
vi.mock('@/lib/files/save-as', () => ({
  saveBytesAs: vi.fn(async (name: string, bytes: Uint8Array) => {
    saved.calls.push({ name, bytes: Array.from(bytes) })
    return `C:\\descargas\\${name}`
  }),
}))

import { setFileStoreForTests, type FileStore } from '@/lib/db/files'
import { downloadAttachment } from '@/lib/db/attachments'

afterEach(() => {
  setFileStoreForTests(null)
  saved.calls = []
})

describe('downloadAttachment', () => {
  it('lee el archivo del almacén y lo guarda con su nombre (sin navegar la ventana)', async () => {
    const store: FileStore = {
      save: vi.fn(),
      urlFor: (p) => `fake://${p}`,
      remove: vi.fn(),
      read: vi.fn(async () => new Uint8Array([1, 2, 3])),
    }
    setFileStoreForTests(store)
    const where = await downloadAttachment('attachments/x.pdf', 'Informe.pdf')
    expect(store.read).toHaveBeenCalledWith('attachments/x.pdf')
    expect(saved.calls).toEqual([{ name: 'Informe.pdf', bytes: [1, 2, 3] }])
    expect(where).toBe('C:\\descargas\\Informe.pdf')
  })
})
