import { describe, it, expect, vi } from 'vitest'
import { performRestore, type RestoreIO } from '@/lib/backup/restore'

const SQLITE = new Uint8Array([...new TextEncoder().encode('SQLite format 3'), 0, 1, 2])

function fakeIO(overrides: Partial<RestoreIO> = {}) {
  const calls: string[] = []
  const io: RestoreIO = {
    snapshotCurrent: vi.fn(async () => { calls.push('snapshot'); return new Uint8Array([1]) }),
    writeAutoBackup: vi.fn(async () => { calls.push('autobackup'); return 'C:\\datos\\backups\\antes-de-restaurar-x.zip' }),
    closeDb: vi.fn(async () => { calls.push('close') }),
    writeTempDb: vi.fn(async () => { calls.push('tempdb') }),
    writeTempFile: vi.fn(async (rel: string) => { calls.push(`tempfile:${rel}`) }),
    swapIn: vi.fn(async () => { calls.push('swap') }),
    cleanupTemp: vi.fn(async () => { calls.push('cleanup') }),
    ...overrides,
  }
  return { io, calls }
}

const archive = { db: SQLITE, files: { 'images/a.png': new Uint8Array([9]) } }

describe('performRestore', () => {
  it('respalda, escribe en temporales y solo al final reemplaza', async () => {
    const { io, calls } = fakeIO()
    const r = await performRestore(archive, io, async () => true)
    expect(calls).toEqual(['snapshot', 'autobackup', 'close', 'tempdb', 'tempfile:images/a.png', 'swap'])
    expect(r.autoBackup).toBe('C:\\datos\\backups\\antes-de-restaurar-x.zip')
  })

  it('rechaza una base que no es SQLite antes de tocar nada', async () => {
    const { io, calls } = fakeIO()
    await expect(performRestore({ db: new Uint8Array([1, 2, 3]), files: {} }, io, async () => true))
      .rejects.toThrow('El archivo no es una copia de NoteEvo')
    expect(calls).toEqual([])
  })

  it('si falla una escritura no reemplaza nada, limpia y dice dónde está el respaldo', async () => {
    const { io, calls } = fakeIO({
      writeTempFile: vi.fn(async () => { throw new Error('disk full') }),
    })
    await expect(performRestore(archive, io, async () => true)).rejects.toThrow(
      'No se pudo restaurar la copia. Tus notas actuales no se modificaron. Respaldo automático: C:\\datos\\backups\\antes-de-restaurar-x.zip'
    )
    expect(calls).not.toContain('swap')
    expect(calls.at(-1)).toBe('cleanup')
  })

  it('si la base actual está dañada pregunta antes de restaurar sin respaldo', async () => {
    const { io, calls } = fakeIO({
      snapshotCurrent: vi.fn(async () => { throw new Error('database disk image is malformed') }),
    })
    const ask = vi.fn(async () => false)
    const r = await performRestore(archive, io, ask)
    expect(ask).toHaveBeenCalledOnce()
    expect(r.cancelled).toBe(true)
    expect(calls).toEqual([])

    const { io: io2, calls: calls2 } = fakeIO({
      snapshotCurrent: vi.fn(async () => { throw new Error('malformed') }),
    })
    const r2 = await performRestore(archive, io2, async () => true)
    expect(r2.autoBackup).toBeNull()
    expect(calls2).toEqual(['close', 'tempdb', 'tempfile:images/a.png', 'swap'])
  })
})
