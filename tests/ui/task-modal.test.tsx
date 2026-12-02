import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/lib/db/notes', () => ({
  getAllNotesWithNotebook: vi.fn(async () => [
    { id: 'a', title: 'Plan de viaje', notebooks: { name: 'Personal' } },
  ]),
}))

import TaskModal from '@/components/tasks/TaskModal'
import { localDateKey } from '@/lib/tasks/when'

const today = () => localDateKey(new Date())

describe('Nueva tarea con fila de propiedades', () => {
  it('Esc con el panel de nota abierto cierra solo el panel', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TaskModal onClose={onClose} onSave={vi.fn()} />)
    await user.click(await screen.findByRole('button', { name: /Nota: Sin nota/ }))
    await screen.findByPlaceholderText('Buscar nota…')
    await user.keyboard('{Escape}')
    expect(screen.queryByPlaceholderText('Buscar nota…')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: /tarea/i })).toBeInTheDocument()
  })

  it('elegir hora sin fecha pone la fecha de hoy y guarda la hora literal', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn(async () => {})
    render(<TaskModal onClose={vi.fn()} onSave={onSave} />)
    await user.type(screen.getByTestId('task-title-input'), 'Llamar')
    await user.click(screen.getByRole('button', { name: /Hora: Todo el día/ }))
    await user.selectOptions(await screen.findByLabelText('Inicio'), '09:00')
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: 'Fecha: Hoy' })).toBeInTheDocument()
    await user.click(screen.getByTestId('task-submit'))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Llamar', due_date: today(), start_time: `${today()}T09:00:00`, end_time: `${today()}T10:00:00`,
    }))
  })

  it('quitar la fecha quita también la hora', async () => {
    const user = userEvent.setup()
    render(<TaskModal onClose={vi.fn()} onSave={vi.fn()} initialDate={today()} initialStartTime="09:00" initialEndTime="10:00" />)
    expect(screen.getByRole('button', { name: 'Hora: 09:00–10:00' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Fecha: Hoy' }))
    await user.click(await screen.findByRole('button', { name: 'Quitar fecha' }))
    expect(screen.getByRole('button', { name: 'Fecha: Sin fecha' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hora: Todo el día' })).toBeInTheDocument()
  })

  it('con Fin anterior a Inicio no deja crear y lo explica', async () => {
    const user = userEvent.setup()
    render(<TaskModal onClose={vi.fn()} onSave={vi.fn()} initialDate={today()} initialStartTime="10:00" initialEndTime="09:00" />)
    await user.type(screen.getByTestId('task-title-input'), 'Algo')
    expect(screen.getByTestId('task-submit')).toBeDisabled()
    expect(screen.getByText('La hora de fin debe ser posterior a la de inicio')).toBeInTheDocument()
  })

  it('Enter en el título crea; Importante y prioridad se guardan', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn(async () => {})
    const onClose = vi.fn()
    render(<TaskModal onClose={onClose} onSave={onSave} />)
    await user.click(screen.getByRole('button', { name: 'Importante' }))
    await user.click(screen.getByRole('button', { name: /Prioridad: Media/ }))
    await user.click(await screen.findByRole('button', { name: 'Alta' }))
    await user.type(screen.getByTestId('task-title-input'), 'Pagar luz{Enter}')
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Pagar luz', due_date: '', start_time: null, end_time: null,
      priority: 'high', is_flagged: true, note_id: null,
    }))
    expect(onClose).toHaveBeenCalled()
  })

  it('si guardar falla, lo dice y no cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<TaskModal onClose={onClose} onSave={vi.fn(async () => { throw new Error('x') })} />)
    await user.type(screen.getByTestId('task-title-input'), 'Algo{Enter}')
    expect(await screen.findByText('No se pudo crear la tarea. Intenta de nuevo.')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })
})
