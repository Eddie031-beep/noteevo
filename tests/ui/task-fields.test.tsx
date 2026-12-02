import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DuePicker from '@/components/tasks/fields/DuePicker'
import TimePicker from '@/components/tasks/fields/TimePicker'
import PriorityPicker from '@/components/tasks/fields/PriorityPicker'
import NotePicker from '@/components/tasks/fields/NotePicker'
import type { NoteWithNotebook } from '@/lib/db/notes'

const now = new Date(2026, 11, 2, 23, 30)

describe('DuePicker', () => {
  it('"Mañana" elige el día siguiente local y cierra el panel', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DuePicker value="" onChange={onChange} now={now} />)
    await user.click(screen.getByRole('button', { name: /Fecha: Sin fecha/ }))
    await user.click(await screen.findByRole('button', { name: 'Mañana' }))
    expect(onChange).toHaveBeenCalledWith('2026-12-03')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('los días pasados están deshabilitados y hoy no', async () => {
    const user = userEvent.setup()
    render(<DuePicker value="" onChange={vi.fn()} now={now} />)
    await user.click(screen.getByRole('button', { name: /Fecha/ }))
    expect(await screen.findByRole('button', { name: 'martes 1 de diciembre' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'miércoles 2 de diciembre' })).toBeEnabled()
  })

  it('el calendario empieza en domingo si así está configurado', async () => {
    const user = userEvent.setup()
    render(<DuePicker value="" onChange={vi.fn()} now={now} weekStartsOn={0} />)
    await user.click(screen.getByRole('button', { name: /Fecha/ }))
    const heads = await screen.findAllByRole('columnheader')
    expect(heads[0]).toHaveTextContent('D')
  })

  it('"Quitar fecha" deja la tarea sin fecha', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DuePicker value="2026-12-09" onChange={onChange} now={now} />)
    await user.click(screen.getByRole('button', { name: /Fecha: mié 9 dic/ }))
    await user.click(await screen.findByRole('button', { name: 'Quitar fecha' }))
    expect(onChange).toHaveBeenCalledWith('')
  })
})

describe('TimePicker', () => {
  it('elegir Inicio propone Fin una hora después', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TimePicker start="" end="" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Hora: Todo el día/ }))
    await user.selectOptions(await screen.findByLabelText('Inicio'), '09:00')
    expect(onChange).toHaveBeenLastCalledWith('09:00', '10:00')
  })

  it('Fin anterior a Inicio muestra el error', async () => {
    const user = userEvent.setup()
    render(<TimePicker start="09:00" end="08:00" onChange={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: /Hora/ }))
    expect(await screen.findByText('La hora de fin debe ser posterior a la de inicio')).toBeInTheDocument()
  })
})

describe('PriorityPicker', () => {
  it('elegir Alta avisa con "high"', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<PriorityPicker value="medium" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Prioridad: Media/ }))
    await user.click(await screen.findByRole('button', { name: 'Alta' }))
    expect(onChange).toHaveBeenCalledWith('high')
    rerender(<PriorityPicker value="high" onChange={onChange} />)
    expect(screen.getByRole('button', { name: /Prioridad: Alta/ })).toBeInTheDocument()
  })
})

describe('NotePicker', () => {
  const notes = [
    { id: 'a', title: 'Plan de viaje', notebooks: { name: 'Personal' } },
    { id: 'b', title: 'Reunión', notebooks: null },
  ] as unknown as NoteWithNotebook[]

  it('busca, elige y Esc cierra solo el panel', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<NotePicker notes={notes} value={null} onChange={onChange} />)
    const chip = screen.getByRole('button', { name: /Nota: Sin nota/ })
    await user.click(chip)
    await user.type(await screen.findByPlaceholderText('Buscar nota…'), 'viaje')
    expect(screen.queryByRole('button', { name: /Reunión/ })).toBeNull()
    await user.keyboard('{Escape}')
    expect(screen.queryByPlaceholderText('Buscar nota…')).toBeNull()
    expect(chip).toHaveFocus()
    await user.click(chip)
    await user.click(await screen.findByRole('button', { name: /Plan de viaje/ }))
    expect(onChange).toHaveBeenCalledWith('a')
  })
})
