import { describe, it, expect } from 'vitest'
import { checkManifest, buildArchive, readArchive } from '@/lib/backup/format'

describe('checkManifest', () => {
  it('acepta versiones iguales o anteriores', () => {
    expect(checkManifest({ app: 'noteevo', schemaVersion: 2, createdAt: 'x' }, 2)).toEqual({ ok: true })
    expect(checkManifest({ app: 'noteevo', schemaVersion: 1, createdAt: 'x' }, 2)).toEqual({ ok: true })
  })

  it('rechaza una copia de una versión más nueva', () => {
    expect(checkManifest({ app: 'noteevo', schemaVersion: 3, createdAt: 'x' }, 2)).toEqual({
      ok: false,
      error: 'Esta copia es de una versión más nueva de NoteEvo. Actualiza la app para restaurarla',
    })
  })

  it('rechaza archivos que no son de NoteEvo', () => {
    const error = 'El archivo no es una copia de NoteEvo'
    expect(checkManifest(null, 2)).toEqual({ ok: false, error })
    expect(checkManifest({ app: 'otra', schemaVersion: 1 }, 2)).toEqual({ ok: false, error })
    expect(checkManifest({ app: 'noteevo' }, 2)).toEqual({ ok: false, error })
  })
})

describe('buildArchive / readArchive', () => {
  it('ida y vuelta: base, archivos y manifest', () => {
    const db = new Uint8Array([1, 2, 3])
    const files = { 'images/a.png': new Uint8Array([9, 9]), 'attachments/b.txt': new Uint8Array([7]) }
    const zip = buildArchive({ db, files, schemaVersion: 2, createdAt: '2026-12-01T00:00:00.000Z' })
    const back = readArchive(zip)
    expect(back.manifest).toEqual({ app: 'noteevo', schemaVersion: 2, createdAt: '2026-12-01T00:00:00.000Z' })
    expect(Array.from(back.db ?? [])).toEqual([1, 2, 3])
    expect(Object.keys(back.files).sort()).toEqual(['attachments/b.txt', 'images/a.png'])
    expect(Array.from(back.files['images/a.png'])).toEqual([9, 9])
  })

  it('un zip sin manifest ni base devuelve manifest null', () => {
    const back = readArchive(buildArchive({ db: new Uint8Array(), files: {}, schemaVersion: 1, createdAt: 'x', omitManifest: true }))
    expect(back.manifest).toBeNull()
  })

  it('no acepta rutas de archivo que escapan de files/', () => {
    expect(() => buildArchive({ db: new Uint8Array([1]), files: { '../x': new Uint8Array([1]) }, schemaVersion: 1, createdAt: 'x' }))
      .toThrow('Ruta de archivo no válida')
  })
})

import { isSqliteDb } from '@/lib/backup/format'

describe('isSqliteDb', () => {
  it('reconoce la cabecera de SQLite', () => {
    const ok = new Uint8Array([...new TextEncoder().encode('SQLite format 3'), 0, 16])
    expect(isSqliteDb(ok)).toBe(true)
    expect(isSqliteDb(new Uint8Array([1, 2, 3]))).toBe(false)
    expect(isSqliteDb(new TextEncoder().encode('SQLite format 2\0xx'))).toBe(false)
  })
})
