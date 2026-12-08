import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FiltroCategoria from './FiltroCategoria.jsx'
import { CATEGORIAS, TODAS } from '../../utils/entrenamientos.js'

describe('FiltroCategoria', () => {
  it('muestra el grupo de categorías con la opción actual marcada', () => {
    render(<FiltroCategoria categoria={CATEGORIAS.fuerza} onCambiar={jest.fn()} />)

    const grupo = screen.getByRole('group', { name: 'Filtrar por categoría' })
    expect(grupo).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((radio) => radio.labels[0].textContent)).toEqual([
      'Todas',
      'Cardio',
      'Fuerza',
      'HIIT',
      'Flexibilidad',
    ])
    expect(screen.getByRole('radio', { name: 'Fuerza' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Todas' })).not.toBeChecked()
  })

  it('al elegir una categoría avisa el valor elegido', async () => {
    const usuario = userEvent.setup()
    const onCambiar = jest.fn()
    render(<FiltroCategoria categoria={TODAS} onCambiar={onCambiar} />)

    await usuario.click(screen.getByRole('radio', { name: 'HIIT' }))

    expect(onCambiar).toHaveBeenCalledWith(CATEGORIAS.hiit)
  })

  it('con el teclado, las flechas cambian de categoría', async () => {
    const usuario = userEvent.setup()
    const onCambiar = jest.fn()
    render(<FiltroCategoria categoria={TODAS} onCambiar={onCambiar} />)

    await usuario.tab()
    expect(screen.getByRole('radio', { name: 'Todas' })).toHaveFocus()
    await usuario.keyboard('{ArrowRight}')

    expect(onCambiar).toHaveBeenCalledWith(CATEGORIAS.cardio)
  })
})
