import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TimePicker from '@/components/tasks/fields/TimePicker'

describe('TimePicker al final del día', () => {
  it('Inicio 23:45 deja Fin vacío en vez de un rango inválido', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TimePicker start="" end="" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Hora/ }))
    await user.selectOptions(await screen.findByLabelText('Inicio'), '23:45')
    expect(onChange).toHaveBeenLastCalledWith('23:45', '')
  })

  it('Inicio 23:00 propone Fin 23:59 no existe: propone 23:45 (última opción válida)', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TimePicker start="" end="" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Hora/ }))
    await user.selectOptions(await screen.findByLabelText('Inicio'), '23:00')
    expect(onChange).toHaveBeenLastCalledWith('23:00', '23:45')
  })
})
