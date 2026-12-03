// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { Editor } from '@tiptap/core'
import { sharedEditorExtensions } from '@/lib/editor/extensions'

describe('extensiones del editor', () => {
  it('no registran la misma extensión dos veces', () => {
    const editor = new Editor({ extensions: sharedEditorExtensions })
    const names = editor.extensionManager.extensions.map((e) => e.name)
    const dupes = names.filter((n, i) => names.indexOf(n) !== i)
    editor.destroy()
    expect(dupes).toEqual([])
  })

  it('el subrayado sigue disponible', () => {
    const editor = new Editor({ extensions: sharedEditorExtensions, content: '<p>hola</p>' })
    editor.commands.selectAll()
    expect(editor.commands.toggleUnderline()).toBe(true)
    expect(editor.isActive('underline')).toBe(true)
    editor.destroy()
  })
})
