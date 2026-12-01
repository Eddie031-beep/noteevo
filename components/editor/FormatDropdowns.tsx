'use client'

import { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ChevronDown, Check } from 'lucide-react'
import type { Editor } from '@tiptap/react'
import ToolbarTooltip from './ToolbarTooltip'

// ── Text Color ─────────────────────────────────────────────────────────────
// Único control por SELECCIÓN que queda en la toolbar. La fuente/tamaño/interlineado
// se configuran POR NOTA en NoteTypographyPopover (no por selección).
const COLORS: { value: string | null; label: string }[] = [
  { value: null, label: 'Auto' },
  { value: '#f2f2f2', label: '' },
  { value: '#a0a0a0', label: '' },
  { value: '#ef4444', label: '' },
  { value: '#f97316', label: '' },
  { value: '#eab308', label: '' },
  { value: '#22c55e', label: '' },
  { value: '#06b6d4', label: '' },
  { value: '#3b82f6', label: '' },
  { value: '#8b5cf6', label: '' },
  { value: '#ec4899', label: '' },
  { value: '#c24366', label: '' },
]

export function TextColorPicker({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false)
  const currentColor = editor.getAttributes('textStyle').color as string | undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <ToolbarTooltip label="Color de texto">
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Color de texto"
            className="flex items-center gap-0.5 p-1.5 rounded-control hover:bg-foreground/5 data-[state=open]:bg-foreground/5 transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <span className="text-xs font-bold text-foreground leading-none relative">
              A
              <span
                className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
                style={{ backgroundColor: currentColor ?? 'var(--color-foreground)' }}
              />
            </span>
            <ChevronDown size={10} className="text-muted" />
          </button>
        </PopoverTrigger>
      </ToolbarTooltip>
      <PopoverContent className="w-48 p-3">
        <p className="text-[11px] text-subtle uppercase tracking-wider mb-2">Color de texto</p>
        <div className="grid grid-cols-6 gap-1.5">
          {COLORS.map(({ value, label }) => (
            <button
              key={value ?? 'auto'}
              type="button"
              title={label || value || 'Automático'}
              aria-label={label || value || 'Automático'}
              onClick={() => {
                if (value) editor.chain().focus().setColor(value).run()
                else editor.chain().focus().unsetColor().run()
                setOpen(false)
              }}
              className="w-6 h-6 rounded-item border border-border flex items-center justify-center transition-transform duration-(--motion-fast) hover:scale-110 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              style={{ backgroundColor: value ?? 'transparent' }}
            >
              {!value && <span className="text-[9px] text-muted font-medium">A</span>}
              {value === currentColor && <Check size={10} className="text-white drop-shadow" />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
