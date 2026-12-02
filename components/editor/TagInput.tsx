'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Tag as TagIcon, X, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils/cn'
import { useTagStore } from '@/store/tagStore'
import { getTagsByNote, addTagToNote, removeTagFromNote, createTag } from '@/lib/db/tags'
import { tagOptions, type TagOption } from '@/lib/tags/options'
import type { Tag } from '@/types'

interface Props {
  noteId: string
}

/** Etiquetas de la nota: chips + "Etiqueta" que abre un buscador para añadir o crear. */
export default function TagInput({ noteId }: Props) {
  const { tags: allTags, addTag } = useTagStore()
  const [noteTags, setNoteTags] = useState<Tag[]>([])
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState<number | null>(null)
  const listId = useId()
  const busyRef = useRef(false)

  useEffect(() => {
    let active = true
    getTagsByNote(noteId)
      .then((data) => { if (active) setNoteTags(data) })
      .catch(() => toast.error('No se pudieron cargar las etiquetas de la nota'))
    return () => { active = false }
  }, [noteId])

  const attachedIds = new Set(noteTags.map((t) => t.id))
  const { items, active: suggested, attachedMatch } = tagOptions(allTags, attachedIds, query)
  const active = cursor === null ? suggested : Math.min(cursor, items.length - 1)

  const changeQuery = (q: string) => {
    setQuery(q)
    setCursor(null)
  }

  const choose = async (option: TagOption) => {
    // Un segundo Enter o clic mientras se guarda no debe crear otra igual.
    if (busyRef.current) return
    busyRef.current = true
    try {
      let tag: Tag
      if (option.kind === 'create') {
        tag = await createTag(option.name)
        if (!allTags.some((t) => t.id === tag.id)) addTag(tag)
      } else {
        tag = option.tag
      }
      await addTagToNote(noteId, tag.id)
      setNoteTags((prev) => (prev.some((t) => t.id === tag.id) ? prev : [...prev, tag]))
      changeQuery('')
    } catch {
      toast.error('No se pudo añadir la etiqueta')
    } finally {
      busyRef.current = false
    }
  }

  const remove = async (tag: Tag) => {
    try {
      await removeTagFromNote(noteId, tag.id)
      setNoteTags((prev) => prev.filter((t) => t.id !== tag.id))
    } catch {
      toast.error('No se pudo quitar la etiqueta')
    }
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!items.length) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      const from = active === -1 ? (step === 1 ? -1 : items.length) : active
      setCursor((from + step + items.length) % items.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (active >= 0 && items[active]) choose(items[active])
    }
  }

  const hint = attachedMatch
    ? 'Ya está en esta nota'
    : allTags.length === 0 && !query.trim()
      ? 'Escribe un nombre y pulsa Enter para crear tu primera etiqueta.'
      : items.length === 0 && !query.trim()
        ? 'Esta nota ya tiene todas tus etiquetas. Escribe para crear otra.'
        : null

  return (
    <div className="flex flex-wrap items-center gap-1.5 mb-6">
      <TagIcon size={13} className="text-subtle shrink-0" aria-hidden="true" />

      {noteTags.map((tag) => (
        <span
          key={tag.id}
          className="inline-flex items-center gap-1 h-6 pl-2 pr-1 bg-accent/10 text-accent text-xs rounded-full border border-accent/25"
        >
          {tag.name}
          <button
            type="button"
            aria-label={`Quitar etiqueta ${tag.name}`}
            onClick={() => remove(tag)}
            className="p-0.5 rounded-full hover:bg-accent/15 transition cursor-pointer"
          >
            <X size={10} />
          </button>
        </span>
      ))}

      <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) changeQuery('') }}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-testid="tag-open-btn"
            className="inline-flex items-center gap-1 h-6 px-2 text-xs text-muted hover:text-accent border border-dashed border-border hover:border-accent/40 data-[state=open]:border-accent/60 data-[state=open]:text-accent rounded-full transition cursor-pointer"
          >
            <Plus size={11} aria-hidden="true" />
            {noteTags.length ? 'Etiqueta' : 'Añadir etiqueta'}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-1" aria-label="Etiquetas">
          <input
            type="text"
            autoFocus
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            aria-label="Buscar o crear etiqueta"
            data-testid="tag-input"
            value={query}
            onChange={(e) => changeQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Buscar o crear etiqueta"
            className="w-full bg-transparent px-2.5 py-2 text-sm text-foreground outline-none placeholder:text-subtle border-b border-border"
          />

          <div id={listId} role="listbox" aria-label="Etiquetas disponibles" className="max-h-56 overflow-y-auto py-1">
            {items.map((option, i) => (
              <div
                key={option.kind === 'tag' ? option.tag.id : 'create'}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setCursor(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
                className={cn(
                  'flex items-center gap-2 rounded-item px-2.5 py-1.5 text-sm cursor-pointer transition-colors',
                  i === active ? 'bg-foreground/5 text-foreground' : 'text-muted',
                  option.kind === 'create' && 'text-accent'
                )}
              >
                {option.kind === 'create' ? (
                  <>
                    <Plus size={13} aria-hidden="true" />
                    <span className="truncate">Crear «{option.name}»</span>
                  </>
                ) : (
                  <span className="truncate">{option.tag.name}</span>
                )}
              </div>
            ))}
            {hint && <p className="px-2.5 py-2 text-xs text-subtle leading-relaxed">{hint}</p>}
          </div>

          {items.length > 0 && (
            <p className="px-2.5 pt-1 pb-1.5 border-t border-border text-[11px] text-subtle">
              Flechas para elegir · Enter para añadir
            </p>
          )}
        </PopoverContent>
      </Popover>
    </div>
  )
}
