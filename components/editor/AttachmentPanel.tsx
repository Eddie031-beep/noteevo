'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  getAttachments, uploadAttachment, deleteAttachment,
} from '@/lib/db/attachments'
import type { Attachment } from '@/types'
import {
  Paperclip, X, File, FileText, ImageIcon, Music, Video, Loader2,
} from 'lucide-react'
import DownloadButton from '@/components/files/DownloadButton'

interface UploadItem {
  id: string
  name: string
  progress: number
  error?: string
}

function formatSize(bytes: number | null): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function FileTypeIcon({ type }: { type: string | null }) {
  const t = type ?? ''
  if (t.startsWith('image/')) return <ImageIcon size={13} className="text-accent shrink-0" />
  if (t.startsWith('audio/')) return <Music size={13} className="text-muted shrink-0" />
  if (t.startsWith('video/')) return <Video size={13} className="text-muted shrink-0" />
  if (t === 'application/pdf') return <FileText size={13} className="text-accent shrink-0" />
  return <File size={13} className="text-muted shrink-0" />
}

const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

/**
 * Adjuntos de la nota, discretos: sin archivos no ocupa sitio (solo queda el
 * selector oculto que usa Insertar > Archivo adjunto); con archivos, una fila
 * de chips. Arrastrar archivos sobre `dropTargetRef` (el área del editor)
 * muestra "Suelta para adjuntar" y los sube.
 */
export default function AttachmentPanel({
  noteId,
  dropTargetRef,
}: {
  noteId: string
  dropTargetRef?: React.RefObject<HTMLElement | null>
}) {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [uploads, setUploads] = useState<UploadItem[]>([])
  const [dragging, setDragging] = useState(false)
  // Donde se pinta el aviso "Suelta para adjuntar" (el área del editor).
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getAttachments(noteId).then(setAttachments).catch(() => { /* sin adjuntos */ })
  }, [noteId])

  const processFiles = async (files: File[]) => {
    for (const file of files) {
      const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      setUploads((prev) => [...prev, { id: uploadId, name: file.name, progress: 0 }])

      try {
        const attachment = await uploadAttachment(noteId, file, (pct) => {
          setUploads((prev) =>
            prev.map((u) => u.id === uploadId ? { ...u, progress: pct } : u)
          )
        })
        setAttachments((prev) => [attachment, ...prev])
        setUploads((prev) => prev.filter((u) => u.id !== uploadId))
      } catch {
        setUploads((prev) =>
          prev.map((u) => u.id === uploadId ? { ...u, error: 'Error al subir' } : u)
        )
        setTimeout(() => {
          setUploads((prev) => prev.filter((u) => u.id !== uploadId))
        }, 3000)
      }
    }
  }

  // El listener nativo se registra una vez; siempre llama a la versión actual.
  const processRef = useRef(processFiles)
  useEffect(() => { processRef.current = processFiles })

  // Arrastre sobre el área del editor. `depth` cuenta dragenter/dragleave de los
  // hijos para que el aviso no parpadee al pasar por encima del texto.
  useEffect(() => {
    const target = dropTargetRef?.current
    if (!target) return
    let depth = 0
    // Un arrastre que empieza dentro de la página (p. ej. mover una imagen de la
    // nota) también trae "Files" en Chromium/WebView2: no es un adjunto.
    let internal = false
    const onStart = () => { internal = true }
    const onEnd = () => { internal = false }
    const isExternalFiles = (e: DragEvent) => !internal && hasFiles(e)
    const onEnter = (e: DragEvent) => {
      if (!isExternalFiles(e)) return
      e.preventDefault()
      depth += 1
      setPortalTarget(target)
      setDragging(true)
    }
    const onOver = (e: DragEvent) => { if (isExternalFiles(e)) e.preventDefault() }
    const onLeave = (e: DragEvent) => {
      if (!isExternalFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setDragging(false)
    }
    // En captura: el editor (ProseMirror) no debe recibir los archivos.
    const onDrop = (e: DragEvent) => {
      if (!isExternalFiles(e)) { internal = false; return }
      e.preventDefault()
      e.stopPropagation()
      depth = 0
      setDragging(false)
      void processRef.current(Array.from(e.dataTransfer?.files ?? []))
    }
    document.addEventListener('dragstart', onStart, true)
    document.addEventListener('dragend', onEnd, true)
    target.addEventListener('dragenter', onEnter)
    target.addEventListener('dragover', onOver)
    target.addEventListener('dragleave', onLeave)
    target.addEventListener('drop', onDrop, true)
    return () => {
      document.removeEventListener('dragstart', onStart, true)
      document.removeEventListener('dragend', onEnd, true)
      target.removeEventListener('dragenter', onEnter)
      target.removeEventListener('dragover', onOver)
      target.removeEventListener('dragleave', onLeave)
      target.removeEventListener('drop', onDrop, true)
    }
  }, [dropTargetRef])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    processFiles(files)
  }

  const handleDelete = async (att: Attachment) => {
    setAttachments((prev) => prev.filter((a) => a.id !== att.id))
    try {
      await deleteAttachment(att.id, att.storage_path)
    } catch {
      setAttachments((prev) => [att, ...prev])
    }
  }

  const hasContent = attachments.length > 0 || uploads.length > 0

  const overlay = dragging ? (
    <div className="pointer-events-none absolute inset-3 z-20 rounded-card border-2 border-dashed border-accent bg-background/80 flex flex-col items-center justify-center gap-2">
      <Paperclip size={22} className="text-accent" />
      <p className="text-sm font-medium text-accent">Suelta para adjuntar</p>
    </div>
  ) : null

  return (
    <>
      {overlay && (portalTarget ? createPortal(overlay, portalTarget) : overlay)}

      {hasContent && (
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Archivos adjuntos">
          {uploads.map((upload) => (
            <div
              key={upload.id}
              className="flex items-center gap-2 max-w-64 pl-2.5 pr-3 py-1.5 rounded-control border border-border bg-surface"
            >
              <Loader2 size={13} className="text-accent animate-spin shrink-0" />
              <span className="text-xs text-foreground truncate">{upload.name}</span>
              <span className={`text-[11px] shrink-0 ${upload.error ? 'text-danger' : 'text-subtle'}`}>
                {upload.error ?? `${upload.progress}%`}
              </span>
            </div>
          ))}
          {attachments.map((att) => (
            <div
              key={att.id}
              data-testid="attachment-chip"
              className="group flex items-center gap-2 max-w-64 pl-2.5 pr-1 py-1 rounded-control border border-border bg-surface hover:border-accent/40 transition-colors"
            >
              <FileTypeIcon type={att.file_type} />
              <span className="text-xs text-foreground truncate" title={att.file_name}>{att.file_name}</span>
              {att.file_size !== null && (
                <span className="text-[11px] text-subtle shrink-0">{formatSize(att.file_size)}</span>
              )}
              <span className="flex items-center opacity-60 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <DownloadButton
                  storagePath={att.storage_path}
                  fileName={att.file_name}
                  iconSize={12}
                  className="p-1 text-muted hover:text-foreground transition-colors rounded-item cursor-pointer"
                />
                <button
                  type="button"
                  title="Quitar adjunto"
                  aria-label={`Quitar ${att.file_name}`}
                  onClick={() => handleDelete(att)}
                  className="p-1 text-muted hover:text-danger transition-colors rounded-item cursor-pointer"
                >
                  <X size={12} />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      <input
        ref={inputRef}
        id={`attach-input-${noteId}`}
        data-testid="attachment-input"
        type="file"
        title="Seleccionar archivos"
        multiple
        className="hidden"
        onChange={handleInputChange}
      />
    </>
  )
}
