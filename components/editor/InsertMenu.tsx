'use client'

/*
 * react-hooks/refs: falso positivo. El array `items` contiene closures `action`
 * que referencian `imageInputRef.current`, pero esos closures solo se ejecutan en
 * los handlers onClick, no durante el render. Filter/map solo leen label/keywords/category.
 */
/* eslint-disable react-hooks/refs */

import { useRef, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Plus, Search, Table, Minus, Quote,
  Heading1, Heading2, Heading3, List, ListOrdered,
  CheckSquare, ImageIcon, Paperclip, Code, GitBranch,
  Calendar, Clock, Type, AlertCircle, ChevronRight, BookOpen,
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface InsertItem {
  icon: React.ReactNode
  label: string
  description?: string
  category: string
  keywords: string[]
  action: () => void
}

interface InsertMenuProps {
  editor: Editor
  imageInputRef: React.RefObject<HTMLInputElement | null>
  noteId: string
}

export default function InsertMenu({ editor, imageInputRef, noteId }: InsertMenuProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const items: InsertItem[] = [
    // Esenciales
    {
      icon: <Table size={14} />, label: 'Tabla', description: 'Insertar tabla 3×3',
      category: 'Esenciales', keywords: ['tabla', 'table', 'grid'],
      action: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    {
      icon: <Minus size={14} />, label: 'Divisor', description: 'Línea separadora',
      category: 'Esenciales', keywords: ['divisor', 'linea', 'hr', 'separador'],
      action: () => editor.chain().focus().setHorizontalRule().run(),
    },
    {
      icon: <Quote size={14} />, label: 'Cita',
      category: 'Esenciales', keywords: ['cita', 'quote', 'blockquote'],
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      icon: <AlertCircle size={14} />,
      label: 'Callout',
      description: 'Destacar tips, advertencias o notas',
      category: 'Esenciales',
      keywords: ['callout', 'alerta', 'advertencia', 'tip', 'info', 'nota'],
      action: () =>
        editor.chain().focus().insertContent({
          type: 'callout',
          attrs: { type: 'info' },
          content: [{ type: 'paragraph' }],
        }).run(),
    },
    {
      icon: <ChevronRight size={14} />,
      label: 'Toggle',
      description: 'Bloque colapsable',
      category: 'Esenciales',
      keywords: ['toggle', 'colapsar', 'expandir', 'ocultar', 'colapsable'],
      action: () =>
        editor.chain().focus().insertContent({
          type: 'toggle',
          attrs: { title: 'Toggle', open: true },
          content: [{ type: 'paragraph' }],
        }).run(),
    },
    {
      icon: <BookOpen size={14} />,
      label: 'Tabla de contenidos',
      description: 'Índice auto-generado desde los títulos',
      category: 'Esenciales',
      keywords: ['toc', 'indice', 'tabla', 'contenidos', 'headings', 'titulos'],
      action: () =>
        editor.chain().focus().insertContent({ type: 'tableOfContents' }).run(),
    },
    // Texto
    {
      icon: <Type size={14} />, label: 'Texto normal',
      category: 'Texto', keywords: ['normal', 'párrafo', 'texto', 'p'],
      action: () => editor.chain().focus().setParagraph().run(),
    },
    {
      icon: <Heading1 size={14} />, label: 'Título H1',
      category: 'Texto', keywords: ['h1', 'titulo', 'heading', 'grande'],
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      icon: <Heading2 size={14} />, label: 'Título H2',
      category: 'Texto', keywords: ['h2', 'titulo', 'heading', 'mediano'],
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      icon: <Heading3 size={14} />, label: 'Título H3',
      category: 'Texto', keywords: ['h3', 'titulo', 'heading', 'pequeño'],
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    // Listas
    {
      icon: <List size={14} />, label: 'Lista con viñetas',
      category: 'Listas', keywords: ['lista', 'viñetas', 'bullet'],
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      icon: <ListOrdered size={14} />, label: 'Lista numerada',
      category: 'Listas', keywords: ['lista', 'numerada', 'ordered'],
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      icon: <CheckSquare size={14} />, label: 'Lista de tareas',
      category: 'Listas', keywords: ['checklist', 'tareas', 'checkbox', 'task'],
      action: () => editor.chain().focus().toggleTaskList().run(),
    },
    // Media
    {
      icon: <ImageIcon size={14} />, label: 'Imagen',
      category: 'Media', keywords: ['imagen', 'foto', 'image', 'img'],
      action: () => imageInputRef.current?.click(),
    },
    {
      icon: <Paperclip size={14} />, label: 'Archivo adjunto',
      category: 'Media', keywords: ['archivo', 'adjunto', 'file', 'attachment'],
      action: () => document.getElementById(`attach-input-${noteId}`)?.click(),
    },
    // Avanzado
    {
      icon: <Code size={14} />, label: 'Bloque de código',
      category: 'Avanzado', keywords: ['código', 'code', 'programación', 'codeblock'],
      action: () => editor.chain().focus().toggleCodeBlock().run(),
    },
    {
      icon: <GitBranch size={14} />, label: 'Diagrama Mermaid', description: 'Flowcharts y diagramas',
      category: 'Avanzado', keywords: ['mermaid', 'diagrama', 'flowchart', 'grafico'],
      action: () => editor.chain().focus().insertContent({
        type: 'mermaid',
        attrs: { code: 'flowchart TD\n  A[Inicio] --> B{¿Decisión?}\n  B -->|Sí| C[Acción]\n  B -->|No| D[Fin]' },
      }).run(),
    },
    // Utilidades
    {
      icon: <Calendar size={14} />, label: 'Fecha actual',
      category: 'Utilidades', keywords: ['fecha', 'date', 'hoy', 'dia'],
      action: () => editor.chain().focus().insertContent(
        format(new Date(), "d 'de' MMMM yyyy", { locale: es })
      ).run(),
    },
    {
      icon: <Clock size={14} />, label: 'Hora actual',
      category: 'Utilidades', keywords: ['hora', 'time', 'reloj'],
      action: () => editor.chain().focus().insertContent(
        format(new Date(), 'HH:mm')
      ).run(),
    },
  ]

  const q = query.toLowerCase().trim()
  const filtered = q
    ? items.filter((i) =>
        i.label.toLowerCase().includes(q) ||
        i.keywords.some((k) => k.includes(q))
      )
    : items

  const categories = [...new Set(filtered.map((i) => i.category))]

  const run = (action: () => void) => {
    action()
    setOpen(false)
    setQuery('')
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Insertar elemento"
          className="flex items-center gap-1 px-2 py-1.5 rounded-control text-xs font-medium text-muted hover:bg-foreground/5 hover:text-foreground data-[state=open]:bg-accent/15 data-[state=open]:text-accent transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <Plus size={13} />
          Insertar
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-64 p-0"
        onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus() }}
      >
        <div className="p-2 border-b border-border">
          <div className="flex items-center gap-2 px-2 py-1.5 bg-surface rounded-control">
            <Search size={12} className="text-subtle shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Buscar…"
              aria-label="Buscar elemento para insertar"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-subtle min-w-0"
            />
          </div>
        </div>
        <div className="max-h-72 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-muted text-center py-4">Sin resultados</p>
          ) : (
            categories.map((cat) => (
              <div key={cat}>
                <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold text-subtle uppercase tracking-wider">{cat}</p>
                {filtered
                  .filter((i) => i.category === cat)
                  .map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => run(item.action)}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-item text-left hover:bg-foreground/5 focus-visible:bg-foreground/5 outline-none transition-colors cursor-pointer"
                    >
                      <span className="text-muted shrink-0">{item.icon}</span>
                      <span className="min-w-0">
                        <span className="block text-xs text-foreground">{item.label}</span>
                        {item.description && <span className="block text-[11px] text-subtle">{item.description}</span>}
                      </span>
                    </button>
                  ))}
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
