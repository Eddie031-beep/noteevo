import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'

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
