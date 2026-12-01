'use client'

import { useState } from 'react'
import { Download, Upload, Loader2, HardDrive } from 'lucide-react'
import { exportBackup, restoreBackup } from '@/lib/backup/backup'

/** Tarjeta de Ajustes: exportar y restaurar la copia de seguridad local. */
export default function BackupSettings() {
  const [busy, setBusy] = useState<'export' | 'restore' | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const run = async (kind: 'export' | 'restore') => {
    setBusy(kind)
    setMessage(null)
    try {
      if (kind === 'export') {
        const path = await exportBackup()
        if (path) setMessage({ kind: 'ok', text: `Copia guardada en ${path}` })
      } else {
        await restoreBackup()
      }
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'No se pudo completar la operación' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="p-4 bg-surface rounded-card border border-border">
      <p className="text-sm font-medium text-foreground flex items-center gap-2">
        <HardDrive size={15} className="text-accent" />
        Copia de seguridad
      </p>
      <p className="text-xs text-muted mt-1 leading-relaxed">
        Tus notas viven solo en este equipo. Guarda una copia de vez en cuando (en una memoria USB o
        en tu nube) para no perderlas si algo le pasa al disco.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => run('export')}
          disabled={busy !== null}
          className="flex items-center gap-2 px-4 py-2.5 bg-accent text-white rounded-control text-sm font-medium hover:bg-accent-light disabled:opacity-60 transition cursor-pointer"
        >
          {busy === 'export' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          Exportar copia
        </button>
        <button
          type="button"
          onClick={() => run('restore')}
          disabled={busy !== null}
          className="flex items-center gap-2 px-4 py-2.5 border border-border rounded-control text-sm text-muted hover:text-foreground transition cursor-pointer disabled:opacity-60"
        >
          {busy === 'restore' ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          Restaurar copia
        </button>
      </div>
      {message && (
        <p className={`mt-2 text-xs break-all ${message.kind === 'ok' ? 'text-accent' : 'text-danger'}`}>
          {message.text}
        </p>
      )}
    </div>
  )
}
