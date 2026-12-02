import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, fireEvent } from '@testing-library/react'

vi.mock('@/lib/db/notes', () => ({ createNote: vi.fn() }))

import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { useUIStore } from '@/store/uiStore'

function Harness() {
  useKeyboardShortcuts()
  return <div data-testid="editor" contentEditable suppressContentEditableWarning className="ProseMirror" />
}

beforeEach(() => {
  useUIStore.setState({ isCommandPaletteOpen: false })
})

describe('Atajo Ctrl+K', () => {
  it('abre la paleta aunque el foco esté en el editor', () => {
    const { getByTestId } = render(<Harness />)
    const editor = getByTestId('editor')
    editor.focus()
    fireEvent.keyDown(editor, { key: 'k', ctrlKey: true })
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(true)
  })

  it('abre la paleta desde un campo de texto', () => {
    const { container } = render(<><Harness /><input data-testid="campo" /></>)
    const input = container.querySelector('input')!
    fireEvent.keyDown(input, { key: 'k', ctrlKey: true })
    expect(useUIStore.getState().isCommandPaletteOpen).toBe(true)
  })
})
