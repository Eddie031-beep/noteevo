'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCalmAutoAnimate } from '@/hooks/useCalmAutoAnimate'
import {
  Tag as TagIcon, Search, Pencil, Trash2, ArrowLeft, FileText, MoreHorizontal, Plus, X,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  getTagsWithCount, renameTag, deleteTagWithRelations, getNotesByTag, createTag, removeTagFromNote,
} from '@/lib/db/tags'
import { useTagStore } from '@/store/tagStore'
import { useNoteStore } from '@/store/noteStore'
import { useNotebookStore } from '@/store/notebookStore'
import { useUIStore } from '@/store/uiStore'
import { extractTextPreview } from '@/lib/utils/tiptap'
import { Modal } from '@/components/ui/dialog'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { TagWithCount, Note } from '@/types'

const notesLabel = (n: number) => `${n} ${n === 1 ? 'nota' : 'notas'}`
const errorText = (e: unknown, fallback: string) =>
  e instanceof Error && e.message.startsWith('Ya existe') ? e.message : fallback

const INPUT =
  'flex-1 min-w-0 bg-background border border-border rounded-control px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-accent/60 placeholder:text-subtle'
const PRIMARY =
  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-accent text-white text-xs font-medium hover:bg-accent-light disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer'
const GHOST =
  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-control text-xs text-muted hover:text-foreground hover:bg-foreground/5 transition cursor-pointer'

/** Barra de cabecera común con Archivos, Tareas y Calendario. */
function ViewHeader({ title, subtitle, leading, children }: {
  title: string
  subtitle: string
  leading?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="h-14 px-6 border-b border-border flex items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[45%]">
        {leading}
        <div className="min-w-0">
          <h2 className="font-semibold text-foreground text-sm truncate">{title}</h2>
          <p className="text-xs text-muted whitespace-nowrap">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 min-w-0">{children}</div>
    </div>
  )
}

interface TagRowProps {
  tag: TagWithCount
  onOpen: (tag: TagWithCount) => void
  onRenamed: (id: string, name: string) => void
  onDelete: (tag: TagWithCount) => void
}

function TagRow({ tag, onOpen, onRenamed, onDelete }: TagRowProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(tag.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pendingRename = useRef(false)
  // Mientras guarda, el campo se deshabilita y Chromium dispara blur: no cerrar.
  const savingRef = useRef(false)

  const save = async () => {
    const name = draft.trim()
    if (!name || name === tag.name) { setEditing(false); setError(null); return }
    if (savingRef.current) return
    savingRef.current = true
    setBusy(true)
    setError(null)
    try {
      await renameTag(tag.id, name)
      onRenamed(tag.id, name)
      setEditing(false)
    } catch (e) {
      setError(errorText(e, 'No se pudo renombrar la etiqueta'))
    } finally {
      savingRef.current = false
      setBusy(false)
    }
  }

  return (
    <li className="group">
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="w-7 h-7 rounded-control bg-accent/10 flex items-center justify-center shrink-0" aria-hidden="true">
          <TagIcon size={13} className="text-accent" />
        </div>

        {editing ? (
          <input
            autoFocus
            aria-label={`Nuevo nombre de ${tag.name}`}
            value={draft}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => { if (!savingRef.current && !error) setEditing(false) }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); save() }
              if (e.key === 'Escape') { setEditing(false); setError(null) }
            }}
            className={INPUT}
          />
        ) : (
          <button
            type="button"
            onClick={() => onOpen(tag)}
            className="flex-1 min-w-0 flex items-center justify-between gap-3 text-left rounded-item px-1.5 py-1 hover:bg-foreground/5 transition cursor-pointer"
          >
            <span className="text-sm font-medium text-foreground truncate">{tag.name}</span>
            <span className="text-xs text-subtle tabular-nums shrink-0">{notesLabel(tag.note_count)}</span>
          </button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Opciones de ${tag.name}`}
              className="p-1.5 rounded-item text-subtle hover:text-foreground hover:bg-foreground/5 data-[state=open]:text-foreground transition cursor-pointer"
            >
              <MoreHorizontal size={15} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            onCloseAutoFocus={(e) => {
              // Renombrar: el campo aparece cuando el menú ya soltó el foco.
              if (!pendingRename.current) return
              e.preventDefault()
              pendingRename.current = false
              setDraft(tag.name)
              setError(null)
              setEditing(true)
            }}
          >
            <DropdownMenuItem onSelect={() => onOpen(tag)}>
              <FileText size={14} /> Ver notas
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => { pendingRename.current = true }}>
              <Pencil size={14} /> Renombrar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="danger" onSelect={() => onDelete(tag)}>
              <Trash2 size={14} /> Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {error && <p role="alert" className="px-12 pb-2 -mt-1 text-xs text-danger">{error}</p>}
    </li>
  )
}

function DeleteTagDialog({ tag, onClose, onDeleted }: {
  tag: TagWithCount
  onClose: () => void
  onDeleted: (id: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const remove = async () => {
    setBusy(true)
    try {
      await deleteTagWithRelations(tag.id)
      onDeleted(tag.id)
      onClose()
    } catch {
      toast.error('No se pudo eliminar la etiqueta')
      setBusy(false)
    }
  }
  return (
    <Modal onClose={onClose} title="Eliminar etiqueta" dismissible={!busy} className="max-w-sm">
      <div className="p-5">
        <p className="text-sm font-semibold text-foreground">¿Eliminar «{tag.name}»?</p>
        <p className="mt-1.5 text-sm text-muted leading-relaxed">
          {tag.note_count > 0
            ? `Se quitará de ${notesLabel(tag.note_count)}. Las notas no se borran.`
            : 'Ninguna nota la usa.'}
        </p>
      </div>
      <div className="flex justify-end gap-2 px-5 py-3 border-t border-border">
        <button type="button" onClick={onClose} disabled={busy} className={GHOST}>Cancelar</button>
        <button
          type="button"
          onClick={remove}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-danger text-white text-xs font-medium hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
        >
          Eliminar
        </button>
      </div>
    </Modal>
  )
}

function TagNotesPanel({ tag, onBack }: { tag: TagWithCount; onBack: () => void }) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const { setSelectedNote } = useNoteStore()
  const { notebooks, setSelectedNotebook } = useNotebookStore()
  const { setCurrentView } = useUIStore()
  const [listRef] = useCalmAutoAnimate()

  useEffect(() => {
    let active = true
    getNotesByTag(tag.id)
      .then((data) => { if (active) setNotes(data) })
      .catch(() => { if (active) setNotes([]); toast.error('No se pudieron cargar las notas') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [tag.id])

  const openNote = (note: Note) => {
    setSelectedNote(note)
    const notebook = notebooks.find((nb) => nb.id === note.notebook_id)
    if (notebook) setSelectedNotebook(notebook)
    setCurrentView('notebooks')
  }

  const untag = async (note: Note) => {
    try {
      await removeTagFromNote(note.id, tag.id)
      setNotes((prev) => prev.filter((n) => n.id !== note.id))
    } catch {
      toast.error('No se pudo quitar la etiqueta')
    }
  }

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
      <ViewHeader
        title={tag.name}
        subtitle={loading ? 'Cargando…' : notesLabel(notes.length)}
        leading={
          <button type="button" onClick={onBack} aria-label="Volver a etiquetas" className="p-1.5 -ml-1.5 rounded-item text-muted hover:text-foreground hover:bg-foreground/5 transition cursor-pointer">
            <ArrowLeft size={16} />
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {!loading && notes.length === 0 ? (
          <div className="max-w-3xl flex flex-col items-center gap-2 py-16 text-center">
            <FileText size={28} className="text-subtle" aria-hidden="true" />
            <p className="text-sm text-muted">Ninguna nota usa esta etiqueta</p>
            <p className="text-xs text-subtle">Añádela desde cualquier nota, debajo del título.</p>
          </div>
        ) : (
          <ul ref={listRef} className="max-w-3xl bg-surface border border-border rounded-card divide-y divide-border">
            {notes.map((note) => (
              <li key={note.id} className="group flex items-start gap-2 px-3 py-2.5">
                <button type="button" onClick={() => openNote(note)} className="flex-1 min-w-0 text-left rounded-item px-1.5 py-1 hover:bg-foreground/5 transition cursor-pointer">
                  <p className="text-sm font-medium text-foreground truncate">{note.title || 'Sin título'}</p>
                  <p className="text-xs text-muted mt-0.5 line-clamp-1">{extractTextPreview(note.content) || 'Sin contenido'}</p>
                  <p className="text-[11px] text-subtle mt-1">{format(new Date(note.updated_at), 'd MMM yyyy', { locale: es })}</p>
                </button>
                <button
                  type="button"
                  onClick={() => untag(note)}
                  aria-label={`Quitar «${tag.name}» de ${note.title || 'Sin título'}`}
                  title="Quitar etiqueta de esta nota"
                  className="mt-1 p-1.5 rounded-item text-subtle hover:text-danger hover:bg-foreground/5 opacity-60 group-hover:opacity-100 focus-visible:opacity-100 transition cursor-pointer"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default function TagsView() {
  const [tags, setTags] = useState<TagWithCount[]>([])
  const [listRef] = useCalmAutoAnimate()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [query, setQuery] = useState('')
  const [openTag, setOpenTag] = useState<TagWithCount | null>(null)
  const [deleting, setDeleting] = useState<TagWithCount | null>(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const createRef = useRef<HTMLInputElement>(null)
  const createBusy = useRef(false)
  const [creatingNow, setCreatingNow] = useState(false)
  const { addTag, removeTag, updateTag } = useTagStore()

  const load = useCallback(() => {
    let active = true
    getTagsWithCount()
      .then((data) => { if (active) { setTags(data); setLoadError(false) } })
      .catch(() => { if (active) setLoadError(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  // Al volver del panel de notas se recargan los conteos (pudo quitarse alguna).
  useEffect(() => { if (!openTag) return load() }, [openTag, load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? tags.filter((t) => t.name.toLowerCase().includes(q)) : tags
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  }, [tags, query])

  const startCreating = (name = '') => {
    setNewName(name)
    setCreateError(null)
    setCreating(true)
    setTimeout(() => createRef.current?.focus(), 0)
  }

  const create = async () => {
    const name = newName.trim()
    // Doble clic o doble Enter: una sola creación a la vez.
    if (!name || createBusy.current) return
    createBusy.current = true
    setCreatingNow(true)
    try {
      const tag = await createTag(name)
      if (tags.some((t) => t.id === tag.id)) {
        setCreateError('Ya existe una etiqueta con ese nombre')
        return
      }
      addTag(tag)
      setTags((prev) => [...prev, { id: tag.id, name: tag.name, created_at: tag.created_at, note_count: 0 } as TagWithCount])
      setNewName('')
      setQuery('')
      setCreating(false)
    } catch {
      setCreateError('No se pudo crear la etiqueta')
    } finally {
      createBusy.current = false
      setCreatingNow(false)
    }
  }

  const handleRenamed = (id: string, name: string) => {
    setTags((prev) => prev.map((t) => (t.id === id ? { ...t, name } : t)))
    updateTag(id, name)
  }

  const handleDeleted = (id: string) => {
    setTags((prev) => prev.filter((t) => t.id !== id))
    removeTag(id)
  }

  if (openTag) {
    return <TagNotesPanel key={openTag.id} tag={openTag} onBack={() => setOpenTag(null)} />
  }

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
      <ViewHeader title="Etiquetas" subtitle={`${tags.length} etiqueta${tags.length !== 1 ? 's' : ''}`}>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface rounded-control w-32 lg:w-44 min-w-0">
          <Search size={13} className="text-muted shrink-0" aria-hidden="true" />
          <input
            type="text"
            aria-label="Buscar etiquetas"
            placeholder="Buscar..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-xs text-foreground outline-none min-w-0 placeholder:text-subtle"
          />
        </div>
        <button type="button" onClick={() => startCreating()} className={`${PRIMARY} shrink-0 whitespace-nowrap`}>
          <Plus size={13} /> Nueva etiqueta
        </button>
      </ViewHeader>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <div className="max-w-3xl flex flex-col gap-3">
          {creating && (
            <div className="bg-surface border border-accent/40 rounded-card p-3">
              <div className="flex items-center gap-2">
                <TagIcon size={14} className="text-accent shrink-0" aria-hidden="true" />
                <input
                  ref={createRef}
                  aria-label="Nombre de la etiqueta"
                  placeholder="Nombre de la etiqueta"
                  value={newName}
                  onChange={(e) => { setNewName(e.target.value); setCreateError(null) }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); create() }
                    if (e.key === 'Escape') setCreating(false)
                  }}
                  className={INPUT}
                />
                <button type="button" onClick={create} disabled={!newName.trim() || creatingNow} className={PRIMARY}>Crear</button>
                <button type="button" onClick={() => setCreating(false)} className={GHOST}>Cancelar</button>
              </div>
              {createError && <p role="alert" className="mt-2 pl-6 text-xs text-danger">{createError}</p>}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-muted py-12 text-center">Cargando etiquetas...</p>
          ) : loadError ? (
            <p role="alert" className="text-sm text-danger py-12 text-center">No se pudieron cargar las etiquetas</p>
          ) : tags.length === 0 ? (
            !creating && (
              <div className="bg-surface border border-border rounded-card px-6 py-12 flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-card bg-accent/10 flex items-center justify-center" aria-hidden="true">
                  <TagIcon size={22} className="text-accent" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Sin etiquetas todavía</p>
                  <p className="text-sm text-muted mt-1 max-w-sm">
                    Las etiquetas agrupan notas de distintas libretas. Crea una aquí o desde cualquier nota, debajo del título.
                  </p>
                </div>
                <button type="button" onClick={() => startCreating()} className={`${PRIMARY} mt-1`}>
                  Crear etiqueta
                </button>
              </div>
            )
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-sm text-muted">Ninguna etiqueta coincide con «{query.trim()}»</p>
              <button type="button" onClick={() => startCreating(query.trim())} className={GHOST}>
                <Plus size={13} /> Crear «{query.trim()}»
              </button>
            </div>
          ) : (
            <ul ref={listRef} className="bg-surface border border-border rounded-card divide-y divide-border">
              {filtered.map((tag) => (
                <TagRow key={tag.id} tag={tag} onOpen={setOpenTag} onRenamed={handleRenamed} onDelete={setDeleting} />
              ))}
            </ul>
          )}
        </div>
      </div>

      {deleting && (
        <DeleteTagDialog tag={deleting} onClose={() => setDeleting(null)} onDeleted={handleDeleted} />
      )}
    </div>
  )
}
