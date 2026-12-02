import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, Modal } from '@/components/ui/dialog'

describe('Modal', () => {
  it('cabe en la ventana: alto máximo y margen lateral', () => {
    render(<Modal onClose={() => {}} title="Importar">contenido</Modal>)
    const cls = screen.getByRole('dialog').className
    expect(cls).toContain('max-h-[calc(100dvh-2rem)]')
    expect(cls).toContain('w-[calc(100%-2rem)]')
  })

  it('con dismissible=false, Esc no la cierra (trabajo en curso)', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Modal onClose={onClose} title="Importar" dismissible={false}><button>Importar</button></Modal>)
    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('por defecto Esc la cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Modal onClose={onClose} title="Importar"><button>Importar</button></Modal>)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })
})

describe('Dialog', () => {
  it('Esc cierra la ventana y el foco vuelve al disparador', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger>Nueva libreta</DialogTrigger>
        <DialogContent>
          <DialogTitle>Nueva libreta</DialogTitle>
          <DialogDescription>Ponle un nombre</DialogDescription>
          <input aria-label="Nombre" />
        </DialogContent>
      </Dialog>
    )
    const trigger = screen.getByRole('button', { name: 'Nueva libreta' })
    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('dialog').className).toContain('rounded-window')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
