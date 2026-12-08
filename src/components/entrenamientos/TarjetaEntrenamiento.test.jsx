import { screen, within } from '@testing-library/react'
import TarjetaEntrenamiento from './TarjetaEntrenamiento.jsx'
import { entrenamientos } from '../../mocks/datos.js'
import { renderizar } from '../../test/renderizar.jsx'

const core = entrenamientos.find((entrenamiento) => entrenamiento.titulo === 'Core')

describe('TarjetaEntrenamiento', () => {
  it('muestra el título, la categoría, el nivel, la duración y la descripción', () => {
    renderizar(<TarjetaEntrenamiento entrenamiento={core} />)

    const tarjeta = screen.getByRole('article')
    expect(within(tarjeta).getByRole('heading', { level: 2, name: 'Core' })).toBeInTheDocument()
    expect(within(tarjeta).getByText('Fuerza')).toBeInTheDocument()
    expect(within(tarjeta).getByText('Principiante')).toBeInTheDocument()
    expect(within(tarjeta).getByText('Duración: 20 min')).toBeInTheDocument()
    expect(within(tarjeta).getByText(core.descripcion)).toBeInTheDocument()
  })

  it('enlaza al detalle con un nombre accesible que incluye el entrenamiento', () => {
    renderizar(<TarjetaEntrenamiento entrenamiento={core} />)

    expect(screen.getByRole('link', { name: 'Ver ejercicios de Core' })).toHaveAttribute(
      'href',
      `/entrenamientos/${core.id}`,
    )
  })
})
