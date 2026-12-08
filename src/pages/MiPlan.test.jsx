import { screen, within } from '@testing-library/react'
import { NOMBRE_SITIO } from '../config/sitio.js'
import { definirGlobal } from '../test/globales.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { API } from '../test/servidor.js'
import { simularSoloFecha } from '../test/temporizadores.js'
import { CLAVE_PESO } from '../utils/perfil.js'
import { CLAVE_PLAN } from '../utils/plan.js'

const SALTO = { id: 3, titulo: 'Salto de cuerda', categoria: 'cardio', duracionMinutos: 15, met: 11.8, sesiones: [] }
const CORE = { id: 6, titulo: 'Core', categoria: 'fuerza', duracionMinutos: 20, met: 2.8, sesiones: ['2026-12-01'] }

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
    expect(tarjeta('Salto de cuerda')).toHaveTextContent('Por sesión: 15 min · 217 kcal · intensidad vigorosa')
    expect(tarjeta('Core')).toHaveTextContent('intensidad ligera')
    expect(tarjeta('Salto de cuerda')).toHaveTextContent('0 sesiones')
    expect(tarjeta('Core')).toHaveTextContent('1 sesión · última: mar, 1 dic 2026')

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
      // Semana del lunes 7 al domingo 13: el salto (vigorosa) cuenta doble y la sesión de core es
      // de la semana anterior
      expect(screen.getByRole('progressbar', { name: 'Meta semanal' })).toHaveAttribute('value', '30')
      expect(screen.getByText(/de 150 min esta semana/)).toHaveTextContent('30 de 150 min esta semana')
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

  describe('meta semanal', () => {
    afterEach(() => jest.useRealTimers())

    it('con 150 minutos o más la marca como cumplida y la barra queda llena', async () => {
      simularSoloFecha()
      jest.setSystemTime(new Date(2026, 11, 9, 12, 0))
      // Trote (vigoroso): 3 sesiones de 30 min cuentan como 180 minutos moderados
      guardar([{ id: 2, titulo: 'Trote continuo', categoria: 'cardio', duracionMinutos: 30, met: 8.5, sesiones: ['2026-12-07', '2026-12-08', '2026-12-09'] }])
      renderizarRuta('/mi-plan')
      await esperarPagina()

      expect(screen.getByText(/de 150 min esta semana/)).toHaveTextContent('180 de 150 min esta semana · ¡Meta cumplida!')
      expect(screen.getByRole('progressbar', { name: 'Meta semanal' })).toHaveAttribute('value', '150')
    })
  })

  describe('peso', () => {
    function campoPeso() {
      return screen.getByRole('textbox', { name: 'Peso (kg)' })
    }

    // Valor (dd) del dato "Tu peso"
    function valorPeso() {
      return screen.getByText('Tu peso').nextElementSibling
    }

    it('sin peso guardado muestra 70 kg de referencia y se puede indicar aunque el plan esté vacío', async () => {
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      expect(valorPeso()).toHaveTextContent('70 kg (referencia)')
      expect(screen.queryByRole('textbox', { name: 'Peso (kg)' })).not.toBeInTheDocument()

      const boton = screen.getByRole('button', { name: 'Indicar mi peso' })
      expect(boton).toHaveAttribute('aria-expanded', 'false')
      await usuario.click(boton)

      expect(boton).toHaveAttribute('aria-expanded', 'true')
      expect(campoPeso()).toHaveFocus()
      expect(campoPeso()).toHaveAccessibleDescription(/no sale de este navegador/)
      expect(screen.queryByRole('button', { name: 'Usar 70 kg' })).not.toBeInTheDocument()
    })

    it('al guardar un peso cierra el formulario, devuelve el foco y recalcula las calorías', async () => {
      guardar([{ ...SALTO, sesiones: ['2026-12-01'] }])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Indicar mi peso' }))
      await usuario.type(campoPeso(), '90')
      await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(screen.queryByRole('textbox', { name: 'Peso (kg)' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Cambiar' })).toHaveFocus()
      expect(valorPeso()).toHaveTextContent('90 kg')
      expect(localStorage.getItem(CLAVE_PESO)).toBe('90')
      expect(tarjeta('Salto de cuerda')).toHaveTextContent('279 kcal')
      expect(valorProgreso('Calorías estimadas')).toHaveTextContent('279 kcal')
    })

    it('acepta coma decimal y al cambiarlo muestra el peso guardado en el campo', async () => {
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()
      await usuario.click(screen.getByRole('button', { name: 'Indicar mi peso' }))
      await usuario.type(campoPeso(), '72,5')
      await usuario.keyboard('{Enter}')

      expect(valorPeso()).toHaveTextContent('72,5 kg')

      await usuario.click(screen.getByRole('button', { name: 'Cambiar' }))
      expect(campoPeso()).toHaveValue('72,5')
    })

    it.each(['abc', '20', '72,55'])('un peso inválido (%s) deja el formulario abierto con el error junto al campo', async (texto) => {
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Indicar mi peso' }))
      await usuario.type(campoPeso(), texto)
      await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(campoPeso()).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByRole('alert')).toHaveTextContent('Escribe un peso entre 30 y 300 kg')
      expect(campoPeso()).toHaveAccessibleDescription(/Escribe un peso entre 30 y 300 kg, con un decimal como máximo\./)
      expect(localStorage.getItem(CLAVE_PESO)).toBeNull()
    })

    it('"Cancelar" cierra sin guardar y devuelve el foco', async () => {
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()

      await usuario.click(screen.getByRole('button', { name: 'Indicar mi peso' }))
      await usuario.type(campoPeso(), '90')
      await usuario.click(screen.getByRole('button', { name: 'Cancelar' }))

      expect(screen.queryByRole('textbox', { name: 'Peso (kg)' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Indicar mi peso' })).toHaveFocus()
      expect(localStorage.getItem(CLAVE_PESO)).toBeNull()
    })

    it('"Usar 70 kg" borra el peso guardado y vuelve al de referencia', async () => {
      localStorage.setItem(CLAVE_PESO, '90')
      guardar([{ ...SALTO, sesiones: ['2026-12-01'] }])
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()
      expect(tarjeta('Salto de cuerda')).toHaveTextContent('279 kcal')

      await usuario.click(screen.getByRole('button', { name: 'Cambiar' }))
      await usuario.click(screen.getByRole('button', { name: 'Usar 70 kg' }))

      expect(localStorage.getItem(CLAVE_PESO)).toBeNull()
      expect(valorPeso()).toHaveTextContent('70 kg (referencia)')
      expect(tarjeta('Salto de cuerda')).toHaveTextContent('217 kcal')
    })

    it('si no se puede guardar, lo usa durante la visita y lo avisa', async () => {
      const { usuario } = renderizarRuta('/mi-plan')
      await esperarPagina()
      definirGlobal('localStorage', {
        get() {
          throw new DOMException('Access is denied for this document.', 'SecurityError')
        },
      })

      await usuario.click(screen.getByRole('button', { name: 'Indicar mi peso' }))
      await usuario.type(campoPeso(), '80')
      await usuario.click(screen.getByRole('button', { name: 'Guardar' }))

      expect(valorPeso()).toHaveTextContent('80 kg')
      expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar tu peso')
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
      expect(within(confirmacion).getByRole('button', { name: 'Sí, quitar' })).toHaveFocus()

      await usuario.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }))
      expect(tarjeta('Core')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Quitar del plan Core' })).toHaveFocus()
      expect(leerGuardado()).toHaveLength(2)

      await usuario.click(screen.getByRole('button', { name: 'Quitar del plan Core' }))
      await usuario.click(screen.getByRole('button', { name: 'Sí, quitar' }))

      expect(screen.queryByRole('heading', { level: 2, name: 'Core' })).not.toBeInTheDocument()
      // La tarjeta desaparece: el foco pasa al título de la página
      expect(screen.getByRole('heading', { level: 1, name: 'Mi plan' })).toHaveFocus()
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
