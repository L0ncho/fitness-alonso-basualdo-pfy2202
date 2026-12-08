import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { TIEMPO_LIMITE_MS, VIGENCIA_CACHE_MS } from '../config/api.js'
import { NOMBRE_SITIO } from '../config/sitio.js'
import { entrenamientos } from '../mocks/datos.js'
import { DEMORA_LENTA } from '../mocks/handlers.js'
import { CLAVE_SIMULACION, MODOS } from '../mocks/simulacion.js'
import { registrarPeticiones } from '../test/peticiones.js'
import { ESPERA, renderizarRuta } from '../test/renderizar.jsx'
import { API, server } from '../test/servidor.js'
import { avanzar, simularSoloFecha } from '../test/temporizadores.js'

const RUTA_LISTADO = `${API}/entrenamientos`
// Más que la demora máxima del mock en modo normal (900 ms)
const DEMORA_NORMAL_MAXIMA = 1000
const CARDIO = entrenamientos.filter((entrenamiento) => entrenamiento.categoria === 'cardio')
const FUERZA = entrenamientos.filter((entrenamiento) => entrenamiento.categoria === 'fuerza')

function resumen({ id, titulo, categoria, nivel, duracionMinutos, descripcion }) {
  return { id, titulo, categoria, nivel, duracionMinutos, descripcion }
}

function esperarTarjetas() {
  return screen.findAllByRole('article', {}, ESPERA)
}

function titulosTarjetas() {
  return screen
    .getAllByRole('article')
    .map((tarjeta) => within(tarjeta).getByRole('heading', { level: 2 }).textContent)
}

function ubicacion() {
  return screen.getByRole('status', { name: 'Ubicación actual' })
}

function navegacion() {
  return screen.getByRole('navigation', { name: 'Navegación principal' })
}

function selectorSimulacion() {
  return screen.getByRole('combobox', { name: 'Simulación de la API' })
}

describe('Entrenamientos', () => {
  describe('listado', () => {
    it('muestra la carga y después las tarjetas con sus datos y el enlace a cada detalle', async () => {
      renderizarRuta('/entrenamientos')

      expect(await screen.findByText('Cargando entrenamientos…', {}, ESPERA)).toBeInTheDocument()
      expect(await esperarTarjetas()).toHaveLength(entrenamientos.length)
      expect(screen.queryByText('Cargando entrenamientos…')).not.toBeInTheDocument()
      expect(titulosTarjetas()).toEqual(entrenamientos.map((entrenamiento) => entrenamiento.titulo))
      expect(
        screen.getByText(`Mostrando ${entrenamientos.length} de ${entrenamientos.length} entrenamientos`),
      ).toBeInTheDocument()

      for (const entrenamiento of entrenamientos) {
        expect(
          screen.getByRole('link', { name: `Ver ejercicios de ${entrenamiento.titulo}` }),
        ).toHaveAttribute('href', `/entrenamientos/${entrenamiento.id}`)
      }
    })

    it('cada tarjeta muestra la categoría, el nivel y la duración', async () => {
      renderizarRuta('/entrenamientos')
      await esperarTarjetas()

      const tarjeta = screen.getByRole('heading', { level: 2, name: 'Tabata' }).closest('article')
      expect(tarjeta).toHaveTextContent('Categoría: HIIT')
      expect(tarjeta).toHaveTextContent('Nivel: Avanzado')
      expect(tarjeta).toHaveTextContent('Duración: 20 min')
    })

    it('una lista vacía muestra el aviso con Reintentar, que vuelve a consultar', async () => {
      server.use(http.get(RUTA_LISTADO, () => HttpResponse.json([])))
      const { usuario } = renderizarRuta('/entrenamientos')

      expect(await screen.findByText('Sin entrenamientos disponibles', {}, ESPERA)).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
      expect(screen.queryByRole('group', { name: 'Filtrar por categoría' })).not.toBeInTheDocument()

      server.resetHandlers()
      await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))

      expect(await esperarTarjetas()).toHaveLength(entrenamientos.length)
      expect(screen.queryByText('Sin entrenamientos disponibles')).not.toBeInTheDocument()
    })
  })

  describe('filtro por categoría', () => {
    it('al elegir una categoría actualiza ?categoria= y deja solo sus entrenamientos', async () => {
      const { usuario } = renderizarRuta('/entrenamientos', { conUbicacion: true })
      await esperarTarjetas()

      await usuario.click(screen.getByRole('radio', { name: 'Cardio' }))

      expect(ubicacion()).toHaveTextContent('/entrenamientos?categoria=cardio')
      expect(screen.getByRole('radio', { name: 'Cardio' })).toBeChecked()
      expect(titulosTarjetas()).toEqual(CARDIO.map((entrenamiento) => entrenamiento.titulo))
      expect(
        screen.getByText(`Mostrando ${CARDIO.length} de ${entrenamientos.length} entrenamientos`),
      ).toBeInTheDocument()
    })

    it('la URL con ?categoria= abre la página ya filtrada', async () => {
      renderizarRuta('/entrenamientos?categoria=fuerza')
      await esperarTarjetas()

      expect(screen.getByRole('radio', { name: 'Fuerza' })).toBeChecked()
      expect(titulosTarjetas()).toEqual(FUERZA.map((entrenamiento) => entrenamiento.titulo))
    })

    it('volver a "Todas" quita el parámetro y muestra todos los entrenamientos', async () => {
      const { usuario } = renderizarRuta('/entrenamientos?categoria=cardio', { conUbicacion: true })
      await esperarTarjetas()

      await usuario.click(screen.getByRole('radio', { name: 'Todas' }))

      expect(ubicacion()).toHaveTextContent(/^\/entrenamientos$/)
      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
    })

    it('una categoría desconocida en la URL se trata como "Todas"', async () => {
      renderizarRuta('/entrenamientos?categoria=natacion')
      await esperarTarjetas()

      expect(screen.getByRole('radio', { name: 'Todas' })).toBeChecked()
      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
    })

    it('una categoría sin entrenamientos lo informa y su enlace vuelve a mostrar todos', async () => {
      server.use(http.get(RUTA_LISTADO, () => HttpResponse.json(CARDIO.map(resumen))))
      const { usuario } = renderizarRuta('/entrenamientos', { conUbicacion: true })
      await esperarTarjetas()

      await usuario.click(screen.getByRole('radio', { name: 'Flexibilidad' }))

      expect(screen.getByText(/No hay entrenamientos en esta categoría\./)).toBeInTheDocument()
      expect(screen.getByText(`Mostrando 0 de ${CARDIO.length} entrenamientos`)).toBeInTheDocument()
      expect(screen.queryByRole('article')).not.toBeInTheDocument()

      await usuario.click(screen.getByRole('link', { name: 'Ver todos los entrenamientos' }))

      expect(ubicacion()).toHaveTextContent(/^\/entrenamientos$/)
      expect(screen.getByRole('radio', { name: 'Todas' })).toBeChecked()
      expect(screen.getAllByRole('article')).toHaveLength(CARDIO.length)
    })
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
      const { usuario } = renderizarRuta('/entrenamientos')

      const alerta = await screen.findByRole('alert', {}, ESPERA)
      expect(alerta).toHaveTextContent(titulo)
      expect(alerta).toHaveTextContent(mensaje)
      expect(within(alerta).getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
      expect(screen.queryByRole('article')).not.toBeInTheDocument()

      await usuario.selectOptions(selectorSimulacion(), 'Normal')
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

      expect(await esperarTarjetas()).toHaveLength(entrenamientos.length)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('una respuesta con estructura inválida muestra "Datos incompletos" sin romper la página', async () => {
      server.use(http.get(RUTA_LISTADO, () => HttpResponse.json([{ id: 1, titulo: 'Sin categoría ni duración' }])))
      const { usuario } = renderizarRuta('/entrenamientos')

      const alerta = await screen.findByRole('alert', {}, ESPERA)
      expect(alerta).toHaveTextContent('Datos incompletos')
      expect(alerta).toHaveTextContent('La respuesta del servidor llegó incompleta o con un formato inválido.')
      expect(screen.getByRole('heading', { level: 1, name: 'Entrenamientos' })).toBeInTheDocument()
      expect(screen.queryByText('Sin categoría ni duración')).not.toBeInTheDocument()

      server.resetHandlers()
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))

      expect(await esperarTarjetas()).toHaveLength(entrenamientos.length)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('tiempo límite', () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => jest.useRealTimers())

    function renderizarConReloj() {
      return renderizarRuta('/entrenamientos', { opcionesUsuario: { advanceTimers: jest.advanceTimersByTime } })
    }

    it('sin respuesta, al superar el tiempo límite muestra "Tiempo agotado" con Reintentar, que se recupera', async () => {
      sessionStorage.setItem(CLAVE_SIMULACION, MODOS.sinRespuesta)
      const peticiones = registrarPeticiones(RUTA_LISTADO)
      const { usuario } = renderizarConReloj()
      await avanzar(0)
      expect(screen.getByText('Cargando entrenamientos…')).toBeInTheDocument()
      expect(peticiones).toHaveLength(1)

      await avanzar(TIEMPO_LIMITE_MS - 1)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByText('Cargando entrenamientos…')).toBeInTheDocument()

      await avanzar(1)
      const alerta = screen.getByRole('alert')
      expect(alerta).toHaveTextContent('Tiempo agotado')
      expect(alerta).toHaveTextContent('El servidor tardó demasiado en responder. Intenta nuevamente.')
      expect(screen.queryByText('Cargando entrenamientos…')).not.toBeInTheDocument()

      await usuario.selectOptions(selectorSimulacion(), 'Normal')
      await usuario.click(within(alerta).getByRole('button', { name: 'Reintentar' }))
      await avanzar(DEMORA_NORMAL_MAXIMA)

      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('la respuesta lenta (4 s) llega sin activar el tiempo límite', async () => {
      sessionStorage.setItem(CLAVE_SIMULACION, MODOS.lenta)
      renderizarConReloj()
      await avanzar(0)

      await avanzar(DEMORA_LENTA - 1)
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
      await avanzar(1)

      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
      await avanzar(TIEMPO_LIMITE_MS)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('caché', () => {
    const INICIO = new Date('2026-11-27T12:00:00Z').getTime()

    beforeEach(() => {
      simularSoloFecha()
      jest.setSystemTime(INICIO)
    })

    afterEach(() => jest.useRealTimers())

    async function irAInicioYVolver(usuario) {
      await usuario.click(within(navegacion()).getByRole('link', { name: 'Inicio' }))
      await screen.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }, ESPERA)
      await usuario.click(within(navegacion()).getByRole('link', { name: 'Entrenamientos' }))
    }

    it('antes de vencer, volver al listado no hace una petición nueva', async () => {
      const peticiones = registrarPeticiones(RUTA_LISTADO)
      const { usuario } = renderizarRuta('/entrenamientos')
      await esperarTarjetas()

      jest.setSystemTime(INICIO + VIGENCIA_CACHE_MS - 1)
      await irAInicioYVolver(usuario)

      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
      expect(screen.queryByText('Cargando entrenamientos…')).not.toBeInTheDocument()
      expect(peticiones).toHaveLength(1)
    })

    it('después de vencer muestra los datos anteriores mientras los actualiza con una petición nueva', async () => {
      const peticiones = registrarPeticiones(RUTA_LISTADO)
      const { usuario } = renderizarRuta('/entrenamientos')
      await esperarTarjetas()

      jest.setSystemTime(INICIO + VIGENCIA_CACHE_MS)
      await irAInicioYVolver(usuario)

      const tarjetas = screen.getAllByRole('article')
      expect(tarjetas).toHaveLength(entrenamientos.length)
      expect(screen.getByText('Cargando entrenamientos…')).toBeInTheDocument()
      expect(tarjetas[0].closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true')

      await waitFor(() => expect(screen.queryByText('Cargando entrenamientos…')).not.toBeInTheDocument(), ESPERA)
      expect(tarjetas[0].closest('[aria-busy]')).toHaveAttribute('aria-busy', 'false')
      expect(screen.getAllByRole('article')).toHaveLength(entrenamientos.length)
      expect(peticiones).toHaveLength(2)
    })
  })

  it('salir mientras carga cancela la consulta sin mostrar un error al volver', async () => {
    const consoleError = jest.spyOn(console, 'error')
    const peticiones = registrarPeticiones(RUTA_LISTADO)
    const { usuario } = renderizarRuta('/entrenamientos')
    await screen.findByText('Cargando entrenamientos…', {}, ESPERA)

    await usuario.click(within(navegacion()).getByRole('link', { name: 'Inicio' }))
    await screen.findByRole('heading', { level: 1, name: `Te damos la bienvenida a ${NOMBRE_SITIO}` }, ESPERA)
    await waitFor(() => expect(peticiones[0].signal.aborted).toBe(true))

    await usuario.click(within(navegacion()).getByRole('link', { name: 'Entrenamientos' }))

    expect(await esperarTarjetas()).toHaveLength(entrenamientos.length)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(consoleError).not.toHaveBeenCalled()
    consoleError.mockRestore()
  })
})
