import { screen, waitFor, within } from '@testing-library/react'
import { graphql, HttpResponse } from 'msw'
import { TIEMPO_LIMITE_MS, VIGENCIA_CACHE_MS } from '../config/api.js'
import { NOMBRE_SITIO } from '../config/sitio.js'
import { ejercicios, entrenamientos } from '../mocks/datos.js'
import { DEMORA_LENTA, ENDPOINT_GRAPHQL } from '../mocks/handlers.js'
import { CLAVE_SIMULACION, MODOS } from '../mocks/simulacion.js'
import { definirGlobal } from '../test/globales.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { server } from '../test/servidor.js'
import { avanzar, simularSoloFecha } from '../test/temporizadores.js'
import { CLAVE_PESO } from '../utils/perfil.js'
import { CLAVE_PLAN } from '../utils/plan.js'

// Más que la demora máxima del mock en modo normal (900 ms)
const DEMORA_NORMAL_MAXIMA = 1000

const SALTO = entrenamientos.find((entrenamiento) => entrenamiento.id === 3)
const EJERCICIOS_SALTO = ejercicios.filter((ejercicio) => ejercicio.entrenamientoId === 3)

function esperarEntrenamiento(titulo = SALTO.titulo) {
  return screen.findByRole('heading', { level: 1, name: titulo }, ESPERA)
}

function seccionEjercicios() {
  return screen.getByRole('region', { name: 'Ejercicios' })
}

function resumen() {
  return screen.getByRole('complementary', { name: 'Resumen' })
}

// Valor (dd) de un término (dt) del resumen
function valorResumen(termino) {
  return within(resumen()).getByText(termino).nextElementSibling
}

function esperarFinDeCarga() {
  return waitFor(() => expect(screen.queryByText('Cargando ejercicios…')).not.toBeInTheDocument(), ESPERA)
}

describe('Entrenamiento', () => {
  describe('datos del entrenamiento', () => {
    it('muestra el encabezado, los ejercicios en orden y el resumen con las calorías', async () => {
      renderizarRuta('/entrenamientos/3')

      expect(await esperarEntrenamiento()).toBeInTheDocument()
      await esperarFinDeCarga()
      expect(document.title).toBe(`${SALTO.titulo} | ${NOMBRE_SITIO}`)
      expect(screen.getByRole('main')).toHaveTextContent('Categoría: Cardio')
      expect(screen.getByRole('main')).toHaveTextContent('Nivel: Intermedio')
      expect(screen.getByText(SALTO.descripcion)).toBeInTheDocument()

      const nombres = within(seccionEjercicios())
        .getAllByRole('heading', { level: 3 })
        .map((titulo) => titulo.textContent)
      expect(nombres).toEqual(EJERCICIOS_SALTO.map((ejercicio) => ejercicio.nombre))

      expect(valorResumen('Duración')).toHaveTextContent('15 min')
      expect(valorResumen('Ejercicios')).toHaveTextContent(String(EJERCICIOS_SALTO.length))
      expect(valorResumen('Calorías')).toHaveTextContent('217 kcal')
      expect(within(resumen()).getByText(/persona de 70 kg/)).toBeInTheDocument()
    })

    it('cada ejercicio muestra sus series por tiempo o por repeticiones, el descanso y la indicación', async () => {
      renderizarRuta('/entrenamientos/1')
      await esperarEntrenamiento('Caminata rápida')
      await esperarFinDeCarga()
      const caminata = within(seccionEjercicios()).getByRole('heading', { level: 3, name: 'Caminata rápida' })
        .closest('article')
      expect(caminata).toHaveTextContent('1 × 20 min')
      expect(caminata).toHaveTextContent('Sin descanso')
      expect(caminata).toHaveTextContent('Paso enérgico: puedes hablar, pero no cantar.')
    })

    it('un ejercicio por repeticiones muestra las repeticiones y su descanso', async () => {
      renderizarRuta('/entrenamientos/4')
      await esperarEntrenamiento('Fuerza de tren superior')
      await esperarFinDeCarga()

      const press = within(seccionEjercicios()).getByRole('heading', { level: 3, name: 'Press de banca' })
        .closest('article')
      expect(press).toHaveTextContent('4 × 10 repeticiones')
      expect(press).toHaveTextContent('Descanso: 1 min 30 s')
    })

    it('un entrenamiento sin ejercicios lo informa', async () => {
      server.use(
        graphql.query('DetalleEntrenamiento', () =>
          HttpResponse.json({
            data: {
              entrenamiento: {
                __typename: 'Entrenamiento',
                id: 3,
                titulo: SALTO.titulo,
                categoria: SALTO.categoria,
                nivel: SALTO.nivel,
                duracionMinutos: SALTO.duracionMinutos,
                descripcion: SALTO.descripcion,
                met: SALTO.met,
                calorias: 217,
                ejercicios: [],
              },
            },
          }),
        ),
      )
      renderizarRuta('/entrenamientos/3')

      await esperarEntrenamiento()
      expect(await screen.findByText('Este entrenamiento todavía no tiene ejercicios.')).toBeInTheDocument()
      expect(valorResumen('Ejercicios')).toHaveTextContent('0')
    })
  })

  describe('calorías según el peso', () => {
    it('sin peso guardado ofrece indicarlo en Mi plan', async () => {
      renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()
      await esperarFinDeCarga()

      expect(within(resumen()).getByRole('link', { name: 'Mi plan' })).toHaveAttribute('href', '/mi-plan')
    })

    it('con un peso guardado pide a la API las calorías para ese peso', async () => {
      localStorage.setItem(CLAVE_PESO, '90')
      renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()
      await esperarFinDeCarga()

      // 11,8 × 3,5 × 90 ÷ 200 × 15 = 278,775
      expect(valorResumen('Calorías')).toHaveTextContent('279 kcal')
      expect(within(resumen()).getByText(/para tu peso \(90 kg\)/)).toBeInTheDocument()
    })
  })

  describe('agregar a mi plan', () => {
    it('agrega el entrenamiento, lo guarda y muestra el enlace al plan', async () => {
      const { usuario } = renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()
      await esperarFinDeCarga()

      await usuario.click(within(resumen()).getByRole('button', { name: 'Agregar a mi plan' }))

      expect(within(resumen()).getByText('Está en tu plan.')).toBeInTheDocument()
      const enlacePlan = within(resumen()).getByRole('link', { name: 'Ir a mi plan' })
      expect(enlacePlan).toHaveAttribute('href', '/mi-plan')
      // El botón desaparece: el foco pasa al enlace que lo reemplaza
      expect(enlacePlan).toHaveFocus()
      expect(within(resumen()).queryByRole('button', { name: 'Agregar a mi plan' })).not.toBeInTheDocument()
      expect(JSON.parse(localStorage.getItem(CLAVE_PLAN))).toEqual([
        { id: 3, titulo: SALTO.titulo, categoria: 'cardio', duracionMinutos: 15, met: 11.8, sesiones: [] },
      ])
    })

    it('un entrenamiento que ya está en el plan se muestra así al abrirlo', async () => {
      localStorage.setItem(
        CLAVE_PLAN,
        JSON.stringify([{ id: 3, titulo: SALTO.titulo, categoria: 'cardio', duracionMinutos: 15, met: 11.8, sesiones: [] }]),
      )
      renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()
      await esperarFinDeCarga()

      expect(within(resumen()).getByText('Está en tu plan.')).toBeInTheDocument()
    })

    it('con el almacenamiento bloqueado lo agrega durante la visita y avisa que no se pudo guardar', async () => {
      const { usuario } = renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()
      await esperarFinDeCarga()
      // Como en Chrome con "No se permite guardar datos": leer window.localStorage lanza SecurityError
      definirGlobal('localStorage', {
        get() {
          throw new DOMException('Access is denied for this document.', 'SecurityError')
        },
      })

      await usuario.click(within(resumen()).getByRole('button', { name: 'Agregar a mi plan' }))

      expect(within(resumen()).getByText('Está en tu plan.')).toBeInTheDocument()
      expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar el cambio')
    })
  })

  describe('entrenamiento inválido o inexistente', () => {
    it('un id no numérico muestra el aviso sin consultar la API', async () => {
      const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
      renderizarRuta('/entrenamientos/abc')

      expect(await esperarEntrenamiento('Entrenamiento no encontrado')).toBeInTheDocument()
      const alerta = screen.getByRole('alert')
      expect(alerta).toHaveTextContent('No encontrado')
      expect(alerta).toHaveTextContent('No existe un entrenamiento con el id «abc».')
      expect(within(alerta).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
      expect(within(alerta).getByRole('link', { name: 'Ver todos los entrenamientos' })).toHaveAttribute(
        'href',
        '/entrenamientos',
      )
      expect(document.title).toBe(`Entrenamiento no encontrado | ${NOMBRE_SITIO}`)
      expect(peticiones).toHaveLength(0)
    })

    it.each([MODOS.normal, MODOS.errorServidor])(
      'un entrenamiento inexistente muestra "No encontrado" (modo "%s")',
      async (modo) => {
        sessionStorage.setItem(CLAVE_SIMULACION, modo)
        const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
        renderizarRuta('/entrenamientos/99')

        const alerta = await screen.findByRole('alert', {}, ESPERA)
        expect(alerta).toHaveTextContent('No encontrado')
        expect(alerta).toHaveTextContent('No existe un entrenamiento con el id «99».')
        expect(within(alerta).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
        expect(screen.getByRole('heading', { level: 1, name: 'Entrenamiento no encontrado' })).toBeInTheDocument()
        expect(peticiones).toHaveLength(1)
      },
    )
  })

  describe('errores', () => {
    it.each([
      [MODOS.errorServidor, 'Error del servidor', 'El servidor tuvo un problema. Intenta nuevamente en unos momentos.'],
      [
        MODOS.sinConexion,
        'Sin conexión',
        `No pudimos conectarnos con ${NOMBRE_SITIO}. Revisa tu conexión a internet e intenta nuevamente.`,
      ],
    ])('en modo "%s" muestra "%s" con Reintentar, que se recupera al volver al modo normal', async (modo, titulo, mensaje) => {
      sessionStorage.setItem(CLAVE_SIMULACION, modo)
      const { usuario } = renderizarRuta('/entrenamientos/3')

      const alerta = await screen.findByRole('alert', {}, ESPERA)
      expect(alerta).toHaveTextContent(titulo)
      expect(alerta).toHaveTextContent(mensaje)
      expect(within(alerta).getByRole('link', { name: 'Ver todos los entrenamientos' })).toBeInTheDocument()
      expect(screen.queryByRole('region', { name: 'Ejercicios' })).not.toBeInTheDocument()

      await usuario.selectOptions(screen.getByRole('combobox', { name: 'Simulación de la API' }), 'Normal')
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

      expect(await esperarEntrenamiento()).toBeInTheDocument()
      await esperarFinDeCarga()
      expect(seccionEjercicios()).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('una respuesta con estructura inválida muestra "Datos incompletos" sin romper la página', async () => {
      server.use(
        graphql.query('DetalleEntrenamiento', () =>
          HttpResponse.json({ data: { entrenamiento: { id: 3, titulo: 'Sin ejercicios ni calorías' } } }),
        ),
      )
      const { usuario } = renderizarRuta('/entrenamientos/3')

      const alerta = await screen.findByRole('alert', {}, ESPERA)
      expect(alerta).toHaveTextContent('Datos incompletos')
      expect(screen.getByRole('heading', { level: 1, name: 'Entrenamiento' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument()

      server.resetHandlers()
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

      expect(await esperarEntrenamiento()).toBeInTheDocument()
      await esperarFinDeCarga()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('tiempo límite', () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    function renderizarConReloj() {
      return renderizarRuta('/entrenamientos/3', { opcionesUsuario: { advanceTimers: jest.advanceTimersByTime } })
    }

    it('sin respuesta, al superar el tiempo límite muestra "Tiempo agotado" con Reintentar, que se recupera', async () => {
      sessionStorage.setItem(CLAVE_SIMULACION, MODOS.sinRespuesta)
      const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
      const { usuario } = renderizarConReloj()
      await avanzar(0)
      expect(screen.getByText('Cargando ejercicios…')).toBeInTheDocument()
      expect(peticiones).toHaveLength(1)

      await avanzar(TIEMPO_LIMITE_MS - 1)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      await avanzar(1)
      const alerta = screen.getByRole('alert')
      expect(alerta).toHaveTextContent('Tiempo agotado')
      expect(alerta).toHaveTextContent('El servidor tardó demasiado en responder. Intenta nuevamente.')

      await usuario.selectOptions(screen.getByRole('combobox', { name: 'Simulación de la API' }), 'Normal')
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
      await avanzar(DEMORA_NORMAL_MAXIMA)

      expect(screen.getByRole('heading', { level: 1, name: SALTO.titulo })).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('la respuesta lenta (4 s) llega sin activar el tiempo límite', async () => {
      sessionStorage.setItem(CLAVE_SIMULACION, MODOS.lenta)
      renderizarConReloj()
      await avanzar(0)

      await avanzar(DEMORA_LENTA - 1)
      expect(screen.queryByRole('region', { name: 'Ejercicios' })).not.toBeInTheDocument()
      await avanzar(1)

      expect(screen.getByRole('heading', { level: 1, name: SALTO.titulo })).toBeInTheDocument()
      expect(seccionEjercicios()).toBeInTheDocument()
      await avanzar(TIEMPO_LIMITE_MS)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('caché de Apollo', () => {
    const INICIO = new Date('2026-11-27T12:00:00Z').getTime()

    beforeEach(() => {
      simularSoloFecha()
      jest.setSystemTime(INICIO)
    })

    afterEach(() => jest.useRealTimers())

    // Sale al listado con la navegación y vuelve al entrenamiento con su tarjeta
    async function irAlListadoYVolver(usuario) {
      const navegacion = screen.getByRole('navigation', { name: 'Navegación principal' })
      await usuario.click(within(navegacion).getByRole('link', { name: 'Entrenamientos' }))
      await usuario.click(
        await screen.findByRole('link', { name: `Ver ejercicios de ${SALTO.titulo}` }, ESPERA),
      )
    }

    it('antes de vencer, volver al entrenamiento no hace una petición nueva', async () => {
      const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
      const { usuario } = renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()

      jest.setSystemTime(INICIO + VIGENCIA_CACHE_MS - 1)
      await irAlListadoYVolver(usuario)

      expect(await esperarEntrenamiento()).toBeInTheDocument()
      expect(seccionEjercicios()).toBeInTheDocument()
      expect(screen.queryByText('Cargando ejercicios…')).not.toBeInTheDocument()
      expect(peticiones).toHaveLength(1)
    })

    it('después de vencer muestra los datos anteriores mientras los actualiza', async () => {
      const peticiones = registrarPeticiones(ENDPOINT_GRAPHQL)
      const { usuario } = renderizarRuta('/entrenamientos/3')
      await esperarEntrenamiento()

      jest.setSystemTime(INICIO + VIGENCIA_CACHE_MS)
      await irAlListadoYVolver(usuario)

      expect(await esperarEntrenamiento()).toBeInTheDocument()
      expect(screen.getByText('Cargando ejercicios…')).toBeInTheDocument()
      expect(seccionEjercicios().closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true')

      await esperarFinDeCarga()
      expect(seccionEjercicios().closest('[aria-busy]')).toHaveAttribute('aria-busy', 'false')
      expect(peticiones).toHaveLength(2)
    })
  })
})
