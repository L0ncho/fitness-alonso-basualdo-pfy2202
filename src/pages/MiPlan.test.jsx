import { screen, within } from '@testing-library/react'
import { NOMBRE_SITIO } from '../config/sitio.js'
import { definirGlobal } from '../test/globales.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { API } from '../test/servidor.js'
import { simularSoloFecha } from '../test/temporizadores.js'
import { CLAVE_PLAN } from '../utils/plan.js'

const SALTO = { id: 3, titulo: 'Salto de cuerda', categoria: 'cardio', duracionMinutos: 15, calorias: 217, sesiones: [] }
const CORE = { id: 6, titulo: 'Core', categoria: 'fuerza', duracionMinutos: 20, calorias: 69, sesiones: ['2026-12-01'] }

function guardar(plan) {
  localStorage.setItem(CLAVE_PLAN, JSON.stringify(plan))
}

function leerGuardado() {
  return JSON.parse(localStorage.getItem(CLAVE_PLAN))
}

function tarjeta(titulo) {
  return screen.getByRole('heading', { level: 2, name: titulo }).closest('article')
}

// Valor (dd) de un dato (dt) del progreso
function valorProgreso(termino) {
  const progreso = screen.getByRole('region', { name: 'Tu progreso' })
  return within(progreso).getByText(termino).nextElementSibling
}

function esperarPagina() {
  return screen.findByRole('heading', { level: 1, name: 'Mi plan' }, ESPERA)
}

describe('Mi plan', () => {
  it('explica que el plan se guarda en este navegador, sin cuenta', async () => {
    renderizarRuta('/mi-plan')

    await esperarPagina()
    expect(document.title).toBe(`Mi plan | ${NOMBRE_SITIO}`)
    expect(screen.getByText(/Tu plan se guarda en este navegador: no necesitas una cuenta/)).toBeInTheDocument()
  })

  it('sin entrenamientos muestra el plan vacío con el enlace al listado, sin consultar la API', async () => {
    const peticiones = registrarPeticiones(API)
    renderizarRuta('/mi-plan')
    await esperarPagina()

    expect(screen.getByText('Tu plan está vacío')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver entrenamientos' })).toHaveAttribute('href', '/entrenamientos')
    expect(screen.queryByRole('region', { name: 'Tu progreso' })).not.toBeInTheDocument()
    expect(peticiones).toHaveLength(0)
  })

  it('muestra cada entrenamiento con sus datos por sesión, sus sesiones y el progreso total', async () => {
    guardar([SALTO, CORE])
    renderizarRuta('/mi-plan')
    await esperarPagina()

    expect(within(tarjeta('Salto de cuerda')).getByRole('link', { name: 'Salto de cuerda' })).toHaveAttribute(
      'href',
      '/entrenamientos/3',
    )
    expect(tarjeta('Salto de cuerda')).toHaveTextContent('Por sesión: 15 min · 217 kcal')
    expect(tarjeta('Salto de cuerda')).toHaveTextContent('0 sesiones')
    expect(tarjeta('Core')).toHaveTextContent('1 sesión · última: mar, 1 dic 2026')

    expect(valorProgreso('Entrenamientos en el plan')).toHaveTextContent('2')
    expect(valorProgreso('Sesiones realizadas')).toHaveTextContent('1')
    expect(valorProgreso('Tiempo entrenado')).toHaveTextContent('20 min')
    expect(valorProgreso('Calorías estimadas')).toHaveTextContent('69 kcal')
  })

  describe('registrar sesiones', () => {
    afterEach(() => jest.useRealTimers())

    it('registra la sesión de hoy, actualiza el progreso y la guarda', async () => {
      simularSoloFecha()
      jest.setSystemTime(new Date(2026, 11, 8, 18, 30))
      guardar([SALTO, CORE])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Registrar sesión de hoy de Salto de cuerda' }))

      expect(tarjeta('Salto de cuerda')).toHaveTextContent('1 sesión · última: mar, 8 dic 2026')
      expect(valorProgreso('Sesiones realizadas')).toHaveTextContent('2')
      expect(valorProgreso('Tiempo entrenado')).toHaveTextContent('35 min')
      expect(valorProgreso('Calorías estimadas')).toHaveTextContent('286 kcal')
      expect(leerGuardado()[0].sesiones).toEqual(['2026-12-08'])
    })

    it('el plan con sus sesiones sigue ahí al volver a abrir la página', async () => {
      guardar([SALTO])
      const { usuario, unmount } = renderizarRuta('/mi-plan')
      await esperarPagina()
      await usuario.click(screen.getByRole('button', { name: 'Registrar sesión de hoy de Salto de cuerda' }))
      unmount()

      renderizarRuta('/mi-plan')
      await esperarPagina()

      expect(tarjeta('Salto de cuerda')).toHaveTextContent('1 sesión')
    })
  })

  describe('quitar del plan', () => {
    it('pide confirmar; "Cancelar" lo deja y "Sí, quitar" lo quita y lo guarda', async () => {
      guardar([SALTO, CORE])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Quitar del plan Core' }))
      const confirmacion = screen.getByRole('group', { name: 'Confirmar quitar Core' })
      expect(confirmacion).toHaveTextContent('Se perderán sus sesiones registradas.')

      await usuario.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }))
      expect(tarjeta('Core')).toBeInTheDocument()
      expect(leerGuardado()).toHaveLength(2)

      await usuario.click(screen.getByRole('button', { name: 'Quitar del plan Core' }))
      await usuario.click(screen.getByRole('button', { name: 'Sí, quitar' }))

      expect(screen.queryByRole('heading', { level: 2, name: 'Core' })).not.toBeInTheDocument()
      expect(leerGuardado().map((entrada) => entrada.id)).toEqual([3])
    })

    it('al quitar el último entrenamiento muestra el plan vacío', async () => {
      guardar([SALTO])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Quitar del plan Salto de cuerda' }))
      await usuario.click(screen.getByRole('button', { name: 'Sí, quitar' }))

      expect(screen.getByText('Tu plan está vacío')).toBeInTheDocument()
      expect(leerGuardado()).toEqual([])
    })
  })

  describe('problemas con el almacenamiento', () => {
    it('si lo guardado está dañado, avisa y parte de un plan vacío', async () => {
      localStorage.setItem(CLAVE_PLAN, '[{"id": 3,')
      renderizarRuta('/mi-plan')
      await esperarPagina()

      expect(screen.getByText('No pudimos leer tu plan guardado')).toBeInTheDocument()
      expect(screen.getByText('Tu plan está vacío')).toBeInTheDocument()
    })

    it('si no se puede guardar, el cambio se ve durante la visita y avisa que se perderá', async () => {
      guardar([SALTO])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()
      // Como en Chrome con "No se permite guardar datos": leer window.localStorage lanza SecurityError
      definirGlobal('localStorage', {
        get() {
          throw new DOMException('Access is denied for this document.', 'SecurityError')
        },
      })

      await usuario.click(screen.getByRole('button', { name: 'Registrar sesión de hoy de Salto de cuerda' }))

      expect(tarjeta('Salto de cuerda')).toHaveTextContent('1 sesión')
      expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar el cambio')
    })
  })
})
