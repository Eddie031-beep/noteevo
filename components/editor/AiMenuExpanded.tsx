'use client'

import { useCallback, useRef, useState } from 'react'
import {
  Sparkles,
  ChevronDown,
  Loader2,
  Check,
  X,
  MessageSquare,
  Tag as TagIcon,
  FileText,
  SpellCheck,
  Globe,
  User,
  Pencil,
  List,
  Send,
  Sliders,
  Minimize2,
  Maximize2,
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { localFetch } from '@/lib/local-api'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Types ─────────────────────────────────────────────────────────────────
interface SubItem {
  label: string
  action: string
}

interface MenuItem {
  id: string
  label: string
  icon: React.ReactNode
  needsSelection?: boolean
  action?: string
  submenu?: SubItem[]
}

// ── Menu definition ────────────────────────────────────────────────────────
const ANALYSIS_ITEMS: MenuItem[] = [
  {
    id: 'summarize',
    label: 'Resumir nota',
    icon: <FileText size={13} />,
    action: 'summarize',
  },
  {
    id: 'chat',
    label: 'Chat con la nota',
    icon: <MessageSquare size={13} />,
    action: 'chat',
  },
  {
    id: 'smart_tags',
    label: 'Sugerir etiquetas',
    icon: <TagIcon size={13} />,
    action: 'smart_tags',
  },
]

const TEXT_ITEMS: MenuItem[] = [
  {
    id: 'improve',
    label: 'Mejorar texto',
    icon: <Sparkles size={13} />,
    action: 'improve',
    needsSelection: true,
  },
  {
    id: 'fix_typos',
    label: 'Corregir errores',
    icon: <SpellCheck size={13} />,
    action: 'fix_typos',
    needsSelection: true,
  },
  {
    id: 'humanize',
    label: 'Humanizar',
    icon: <User size={13} />,
    action: 'humanize',
    needsSelection: true,
  },
  {
    id: 'make_shorter',
    label: 'Acortar',
    icon: <Minimize2 size={13} />,
    action: 'make_shorter',
    needsSelection: true,
  },
  {
    id: 'make_longer',
    label: 'Expandir',
    icon: <Maximize2 size={13} />,
    action: 'make_longer',
    needsSelection: true,
  },
  {
    id: 'summarize_sel',
    label: 'Resumir',
    icon: <List size={13} />,
    needsSelection: true,
    submenu: [
      { label: 'Como párrafo', action: 'summarize_paragraph' },
      { label: 'Estructurado', action: 'summarize_structured' },
      { label: 'Como lista', action: 'summarize_bullet' },
    ],
  },
  {
    id: 'tone',
    label: 'Cambiar tono',
    icon: <Sliders size={13} />,
    needsSelection: true,
    submenu: [
      { label: 'Formal', action: 'tone_formal' },
      { label: 'Amigable', action: 'tone_casual' },
      { label: 'Divertido', action: 'tone_funny' },
      { label: 'Engaging', action: 'tone_engaging' },
      { label: 'Conciso', action: 'tone_concise' },
      { label: 'Empático', action: 'tone_empathetic' },
    ],
  },
  {
    id: 'help_write',
    label: 'Ayúdame a escribir',
    icon: <Pencil size={13} />,
    needsSelection: true,
    submenu: [
      { label: 'Introducción', action: 'help_introduction' },
      { label: 'Conclusión', action: 'help_conclusion' },
      { label: 'Título', action: 'help_title' },
    ],
  },
  {
    id: 'translate',
    label: 'Traducir',
    icon: <Globe size={13} />,
    needsSelection: true,
    submenu: [
      { label: 'Inglés', action: 'translate_en' },
      { label: 'Español', action: 'translate_es' },
      { label: 'Francés', action: 'translate_fr' },
      { label: 'Alemán', action: 'translate_de' },
      { label: 'Chino', action: 'translate_zh' },
      { label: 'Japonés', action: 'translate_ja' },
      { label: 'Ruso', action: 'translate_ru' },
      { label: 'Italiano', action: 'translate_it' },
      { label: 'Portugués', action: 'translate_pt' },
      { label: 'Árabe', action: 'translate_ar' },
      { label: 'Hindi', action: 'translate_hi' },
      { label: 'Turco', action: 'translate_tr' },
      { label: 'Indonesio', action: 'translate_id' },
      { label: 'Vietnamita', action: 'translate_vi' },
      { label: 'Coreano', action: 'translate_ko' },
    ],
  },
  {
    id: 'draft',
    label: 'Convertir en',
    icon: <Send size={13} />,
    needsSelection: true,
    submenu: [
      { label: 'Email', action: 'draft_email' },
      { label: 'Post en redes', action: 'draft_social' },
    ],
  },
]

// ── Props ──────────────────────────────────────────────────────────────────
interface Props {
  editor: Editor | null
  noteContent: string
  onSummarize: () => void
  onChat: () => void
  onSmartTags: () => void
}

// ── Component ──────────────────────────────────────────────────────────────
export default function AiMenuExpanded({
  editor,
  onSummarize,
  onChat,
  onSmartTags,
}: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [noSelectionWarning, setNoSelectionWarning] = useState(false)

  // Saved selection range to restore on accept
  const savedFromRef = useRef<number>(0)
  const savedToRef = useRef<number>(0)

  // ── Core action handler ────────────────────────────────────────────────
  const handleAction = useCallback(
    async (action: string) => {
      // Close dropdown for whole-note analysis actions
      if (action === 'summarize') { setOpen(false); onSummarize(); return }
      if (action === 'chat') { setOpen(false); onChat(); return }
      if (action === 'smart_tags') { setOpen(false); onSmartTags(); return }

      // Text actions require a selection
      const sel = editor?.state.selection
      const from = sel?.from ?? 0
      const to = sel?.to ?? 0
      if (!editor || from === to) {
        setNoSelectionWarning(true)
        setTimeout(() => setNoSelectionWarning(false), 2000)
        return
      }

      const selectedText = editor.state.doc.textBetween(from, to, '\n')
      savedFromRef.current = from
      savedToRef.current = to

      setResult(null)
      setError(null)
      setLoading(true)

      try {
        const endpoint = action === 'improve' ? '/api/ai/improve' : '/api/ai/transform'
        const body =
          action === 'improve'
            ? JSON.stringify({ text: selectedText })
            : JSON.stringify({ text: selectedText, action })

        const res = await localFetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })

        if (!res.ok) {
          const data = (await res.json()) as { error?: string }
          throw new Error(data.error ?? 'Error desconocido')
        }

        // Stream the result
        const reader = res.body?.getReader()
        const decoder = new TextDecoder()
        if (!reader) throw new Error('No se pudo leer la respuesta')

        let accumulated = ''
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          accumulated += decoder.decode(value, { stream: true })
          setResult(accumulated)
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al procesar con IA')
      } finally {
        setLoading(false)
      }
    },
    [editor, onSummarize, onChat, onSmartTags]
  )

  // ── Accept / reject ───────────────────────────────────────────────────
  const acceptResult = useCallback(() => {
    if (!editor || result === null) return
    const from = savedFromRef.current
    const to = savedToRef.current
    editor.chain().focus().deleteRange({ from, to }).insertContentAt(from, result.trim()).run()
    setResult(null)
    setOpen(false)
  }, [editor, result])

  const rejectResult = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  // ── Render ─────────────────────────────────────────────────────────────
  // Las acciones de texto dejan el menú abierto para mostrar el resultado
  // (preventDefault en onSelect); las de análisis lo cierran.
  const renderItem = (item: MenuItem) => {
    if (item.submenu) {
      return (
        <DropdownMenuSub key={item.id}>
          <DropdownMenuSubTrigger disabled={loading}>
            <span className="text-subtle">{item.icon}</span>
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-44 max-h-72 overflow-y-auto">
            {item.submenu.map((sub) => (
              <DropdownMenuItem
                key={sub.action}
                disabled={loading}
                onSelect={(e) => { e.preventDefault(); handleAction(sub.action) }}
              >
                {sub.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )
    }
    const keepsOpen = item.needsSelection
    return (
      <DropdownMenuItem
        key={item.id}
        disabled={loading}
        onSelect={(e) => {
          if (keepsOpen) e.preventDefault()
          if (item.action) handleAction(item.action)
        }}
      >
        <span className="text-subtle">{item.icon}</span>
        {item.label}
      </DropdownMenuItem>
    )
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) { setResult(null); setError(null) }
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title="IA"
          aria-label="IA"
          className="flex items-center gap-1 px-2 py-1.5 rounded-control text-xs text-muted hover:bg-foreground/5 hover:text-foreground data-[state=open]:bg-foreground/5 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <Sparkles size={13} className="text-accent" />
          <span>IA</span>
          <ChevronDown size={10} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {noSelectionWarning && (
          <div className="px-2.5 py-2 mb-1 text-xs text-muted bg-foreground/5 rounded-item">Selecciona texto primero</div>
        )}
        {loading && (
          <div className="flex items-center gap-2 px-2.5 py-2 text-xs text-muted">
            <Loader2 size={12} className="animate-spin text-accent" />
            Procesando…
          </div>
        )}
        {result !== null && !loading && (
          <div className="px-2.5 py-2 space-y-2">
            <DropdownMenuLabel className="px-0 py-0">Resultado</DropdownMenuLabel>
            <p className="text-xs text-foreground leading-relaxed max-h-40 overflow-y-auto whitespace-pre-wrap">{result}</p>
            {/* Ítems de menú (no <button>): Radix solo navega menuitems con las flechas. */}
            <div className="flex items-center gap-1.5 pt-1">
              <DropdownMenuItem onSelect={acceptResult} className="gap-1 px-2.5 py-1 rounded-control bg-accent text-white text-xs font-medium data-[highlighted]:bg-accent-light">
                <Check size={11} /> Aceptar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={(e) => { e.preventDefault(); rejectResult() }} className="gap-1 px-2.5 py-1 rounded-control bg-surface text-muted text-xs data-[highlighted]:text-foreground">
                <X size={11} /> Descartar
              </DropdownMenuItem>
            </div>
          </div>
        )}
        {error && !loading && (
          <div className="px-2.5 py-2 space-y-1.5">
            <p className="text-xs text-danger">{error}</p>
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); rejectResult() }} className="px-0 py-0 text-xs text-muted data-[highlighted]:bg-transparent data-[highlighted]:text-foreground">Cerrar</DropdownMenuItem>
          </div>
        )}
        {result === null && !loading && !error && (
          <>
            {ANALYSIS_ITEMS.map(renderItem)}
            <DropdownMenuSeparator />
            {TEXT_ITEMS.map(renderItem)}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
