'use client'

import { useEffect, useState } from 'react'
import { Check, ExternalLink, KeyRound, Loader2 } from 'lucide-react'
import { getApiKey, setApiKey, clearApiKey } from '@/lib/ai/api-key'

/** Tarjeta de Ajustes para la clave de Groq del usuario (IA opcional). */
export default function AiKeySettings() {
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    getApiKey()
      .then((k) => setConfigured(!!k))
      .catch(() => setConfigured(false))
  }, [])

  const save = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await setApiKey(value)
      setValue('')
      setConfigured(true)
      setMessage({ kind: 'ok', text: 'Clave guardada en este equipo' })
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'No se pudo guardar la clave' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await clearApiKey()
      setConfigured(false)
      setMessage({ kind: 'ok', text: 'Clave eliminada' })
    } catch {
      setMessage({ kind: 'error', text: 'No se pudo eliminar la clave' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="p-4 bg-surface rounded-card border border-border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-foreground flex items-center gap-2">
              <KeyRound size={15} className="text-accent" />
              Clave de Groq
            </p>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              La IA de NoteEvo (resumir, mejorar, chat y asistente) usa tu propia clave gratuita de
              Groq. Se guarda solo en este equipo. Sin clave, todo lo demás funciona igual.
            </p>
          </div>
          <span
            className={`shrink-0 text-xs px-2 py-1 rounded-full ${
              configured ? 'bg-accent/15 text-accent' : 'bg-elevated text-muted'
            }`}
          >
            {configured === null ? '…' : configured ? 'Configurada' : 'Sin configurar'}
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="gsk_..."
            autoComplete="off"
            spellCheck={false}
            className="flex-1 px-3 py-2.5 bg-panel border border-border rounded-control text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition"
            style={{ color: 'var(--color-foreground)' }}
          />
          <button
            type="button"
            onClick={save}
            disabled={busy || !value.trim()}
            className="flex items-center gap-2 px-4 py-2.5 bg-accent text-white rounded-control text-sm font-medium hover:bg-accent-light disabled:opacity-60 transition cursor-pointer"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Guardar
          </button>
          {configured && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="px-4 py-2.5 border border-border rounded-control text-sm text-muted hover:text-danger hover:border-danger/40 transition cursor-pointer"
            >
              Quitar
            </button>
          )}
        </div>

        {message && (
          <p className={`mt-2 text-xs ${message.kind === 'ok' ? 'text-accent' : 'text-danger'}`}>
            {message.text}
          </p>
        )}

        <a
          href="https://console.groq.com/keys"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:text-accent-light transition"
        >
          Conseguir una clave gratuita en Groq
          <ExternalLink size={12} />
        </a>
      </div>
    </div>
  )
}
