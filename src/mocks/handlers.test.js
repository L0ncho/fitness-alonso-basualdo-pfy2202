import { print } from 'graphql'
import { ejercicios, entrenamientos } from './datos.js'
import { ENDPOINT_GRAPHQL, esPeticionDeLaApi } from './handlers.js'
import { guardarModoSimulacion, MODOS, OPCIONES_SIMULACION } from './simulacion.js'
import { DETALLE_ENTRENAMIENTO } from '../services/consultas.js'
import { API } from '../test/servidor.js'
import { calcularCalorias, esCategoria, esNivel } from '../utils/entrenamientos.js'

// Pruebas de los handlers REST y GraphQL reales con msw/node, sin pasar por los clientes:
// así se verifica la respuesta tal como la entrega la API simulada. El servidor MSW y la
// limpieza de sessionStorage (modo de simulación) están en src/test/configuracion.js

describe('GET /api/entrenamientos', () => {
  it('en modo normal responde la lista con título, duración, categoría y nivel', async () => {
    const respuesta = await fetch(`${API}/entrenamientos`)
    const cuerpo = await respuesta.json()

    expect(respuesta.status).toBe(200)
    expect(cuerpo.map((entrenamiento) => entrenamiento.id)).toEqual(
      entrenamientos.map((entrenamiento) => entrenamiento.id),
    )
    for (const entrenamiento of cuerpo) {
      // Solo los campos del listado: el MET y los ejercicios quedan para el detalle (GraphQL)
      expect(entrenamiento).toEqual({
        id: expect.any(Number),
        titulo: expect.any(String),
        categoria: expect.any(String),
        nivel: expect.any(String),
        duracionMinutos: expect.any(Number),
        descripcion: expect.any(String),
      })
    }
  })

  it('los ids son enteros positivos y no se repiten', async () => {
    const cuerpo = await (await fetch(`${API}/entrenamientos`)).json()
    const ids = cuerpo.map((entrenamiento) => entrenamiento.id)

    expect(ids.every((id) => Number.isInteger(id) && id > 0)).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('en modo "error del servidor" responde 500 con { mensaje }', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await fetch(`${API}/entrenamientos`)

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({ mensaje: expect.stringMatching(/servidor/) })
  })

  it('en modo "sin conexión" la petición falla como un error de red', async () => {
    guardarModoSimulacion(MODOS.sinConexion)

    await expect(fetch(`${API}/entrenamientos`)).rejects.toThrow(TypeError)
  })
})

describe('modo "sin respuesta"', () => {
  // Temporizadores falsos: se avanza mucho más que cualquier demora del mock sin esperar
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it.each([
    ['REST', () => ({ url: `${API}/entrenamientos`, opciones: {} })],
    [
      'GraphQL',
      () => ({
        url: ENDPOINT_GRAPHQL,
        opciones: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: print(DETALLE_ENTRENAMIENTO), variables: { id: '1', pesoKg: 70 } }),
        },
      }),
    ],
  ])('%s nunca responde; solo termina si el cliente aborta', async (_api, peticion) => {
    guardarModoSimulacion(MODOS.sinRespuesta)
    const { url, opciones } = peticion()
    const controlador = new AbortController()
    let estado = 'pendiente'
    const respuesta = fetch(url, { ...opciones, signal: controlador.signal }).then(
      () => (estado = 'respondida'),
      (error) => (estado = error.name),
    )

    await jest.advanceTimersByTimeAsync(60000)
    expect(estado).toBe('pendiente')

    controlador.abort()
    await respuesta
    expect(estado).toBe('AbortError')
  })

  it('el selector ofrece el modo "Sin respuesta"', () => {
    expect(OPCIONES_SIMULACION).toContainEqual({ valor: MODOS.sinRespuesta, etiqueta: 'Sin respuesta' })
  })
})

describe('datos de entrenamientos y ejercicios', () => {
  it('cada entrenamiento tiene categoría y nivel conocidos, duración positiva y MET del Compendium', () => {
    for (const entrenamiento of entrenamientos) {
      expect(esCategoria(entrenamiento.categoria)).toBe(true)
      expect(esNivel(entrenamiento.nivel)).toBe(true)
      expect(Number.isInteger(entrenamiento.duracionMinutos) && entrenamiento.duracionMinutos > 0).toBe(true)
      expect(entrenamiento.met).toBeGreaterThan(0)
      // Códigos de actividad del Compendium: cinco dígitos
      expect(entrenamiento.codigoCompendium).toMatch(/^\d{5}$/)
    }
  })

  it('hay entrenamientos de las cuatro categorías', () => {
    const categorias = new Set(entrenamientos.map((entrenamiento) => entrenamiento.categoria))
    expect([...categorias].sort()).toEqual(['cardio', 'flexibilidad', 'fuerza', 'hiit'])
  })

  it('los ejercicios tienen ids únicos y un entrenamientoId existente', () => {
    const ids = ejercicios.map((ejercicio) => ejercicio.id)
    const idsEntrenamientos = new Set(entrenamientos.map((entrenamiento) => entrenamiento.id))

    expect(new Set(ids).size).toBe(ids.length)
    expect(ejercicios.every((ejercicio) => idsEntrenamientos.has(ejercicio.entrenamientoId))).toBe(true)
  })

  it('cada entrenamiento tiene al menos tres ejercicios', () => {
    for (const { id } of entrenamientos) {
      expect(ejercicios.filter((ejercicio) => ejercicio.entrenamientoId === id).length).toBeGreaterThanOrEqual(3)
    }
  })

  it('cada ejercicio se mide por repeticiones o por tiempo, nunca por ambos', () => {
    for (const ejercicio of ejercicios) {
      expect((ejercicio.repeticiones === null) !== (ejercicio.duracionSegundos === null)).toBe(true)
    }
  })

  it('los ejercicios medidos solo por tiempo (sin descanso) suman la duración del entrenamiento', () => {
    // Caminata y trote: bloques continuos, sin series ni descansos
    for (const id of [1, 2]) {
      const segundos = ejercicios
        .filter((ejercicio) => ejercicio.entrenamientoId === id)
        .reduce((total, ejercicio) => total + ejercicio.series * ejercicio.duracionSegundos, 0)
      expect(segundos).toBe(entrenamientos.find((entrenamiento) => entrenamiento.id === id).duracionMinutos * 60)
    }
  })
})

describe('GraphQL: consulta DetalleEntrenamiento', () => {
  // Petición GraphQL tal como la envía un cliente: POST con la consulta en texto
  async function consultar(id, consulta = print(DETALLE_ENTRENAMIENTO), pesoKg = 70) {
    return fetch(ENDPOINT_GRAPHQL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: consulta, variables: { id, pesoKg } }),
    })
  }

  it('trae el entrenamiento con sus ejercicios y calorías en una sola respuesta', async () => {
    const respuesta = await consultar('3')
    const { data, errors } = await respuesta.json()

    expect(respuesta.status).toBe(200)
    expect(errors).toBeUndefined()
    expect(data.entrenamiento).toMatchObject({
      id: 3,
      titulo: 'Salto de cuerda',
      categoria: 'cardio',
      nivel: 'intermedio',
      duracionMinutos: 15,
    })
    expect(data.entrenamiento.ejercicios.map((ejercicio) => ejercicio.id)).toEqual([301, 302, 303])
    // Solo los campos pedidos: entrenamientoId y codigoCompendium no son parte del esquema
    expect(data.entrenamiento.ejercicios[0]).toEqual({
      id: 301,
      nombre: 'Salto con ambos pies',
      series: 5,
      repeticiones: null,
      duracionSegundos: 60,
      descansoSegundos: 30,
      indicacion: 'Entre 100 y 120 saltos por minuto, sobre la punta de los pies.',
    })
    expect(data.entrenamiento.met).toBe(11.8)
    expect(data.entrenamiento).not.toHaveProperty('codigoCompendium')
  })

  it.each(entrenamientos.map((entrenamiento) => [entrenamiento.id, entrenamiento]))(
    'las calorías del entrenamiento %i se calculan con su MET y su duración',
    async (id, entrenamiento) => {
      const { data } = await (await consultar(String(id))).json()
      expect(data.entrenamiento.calorias).toBe(calcularCalorias(entrenamiento.met, entrenamiento.duracionMinutos))
    },
  )

  it('salto de cuerda: 11,8 MET × 3,5 × 70 kg ÷ 200 × 15 min ≈ 217 kcal', async () => {
    const { data } = await (await consultar('3')).json()
    expect(data.entrenamiento.calorias).toBe(217)
  })

  it('las calorías se calculan para el peso indicado en el argumento pesoKg', async () => {
    // 11,8 × 3,5 × 90 ÷ 200 × 15 = 278,775
    const { data } = await (await consultar('3', print(DETALLE_ENTRENAMIENTO), 90)).json()
    expect(data.entrenamiento.calorias).toBe(279)
  })

  it('sin el argumento pesoKg, las calorías usan el peso de referencia (70 kg)', async () => {
    const respuesta = await consultar('3', 'query ($id: ID!) { entrenamiento(id: $id) { calorias } }')
    expect(await respuesta.json()).toEqual({ data: { entrenamiento: { calorias: 217 } } })
  })

  it.each([10, 301, 70.25])('un peso fuera de rango o con más de un decimal (%s) responde BAD_USER_INPUT', async (peso) => {
    const { data, errors } = await (await consultar('3', print(DETALLE_ENTRENAMIENTO), peso)).json()
    expect(data).toEqual({ entrenamiento: null })
    expect(errors[0]).toMatchObject({ path: ['entrenamiento', 'calorias'], extensions: { code: 'BAD_USER_INPUT' } })
  })

  it('responde solo los campos que pide la consulta', async () => {
    const respuesta = await consultar('2', 'query ($id: ID!) { entrenamiento(id: $id) { titulo met } }')
    expect(await respuesta.json()).toEqual({ data: { entrenamiento: { titulo: 'Trote continuo', met: 8.5 } } })
  })

  it('"7" y "007" son el mismo entrenamiento', async () => {
    const siete = await (await consultar('7')).json()
    const conCeros = await (await consultar('007')).json()

    expect(conCeros).toEqual(siete)
    expect(siete.data.entrenamiento.id).toBe(7)
  })

  it('un id inexistente responde entrenamiento null y un error NOT_FOUND', async () => {
    const respuesta = await consultar('99')
    const { data, errors } = await respuesta.json()

    expect(respuesta.status).toBe(200)
    expect(data).toEqual({ entrenamiento: null })
    expect(errors).toEqual([
      expect.objectContaining({
        message: 'No existe un entrenamiento con el id «99».',
        path: ['entrenamiento'],
        extensions: { code: 'NOT_FOUND' },
      }),
    ])
  })

  it.each(['abc', '0', '-1', '1.5'])('el id inválido %j responde un error BAD_USER_INPUT', async (id) => {
    const { data, errors } = await (await consultar(id)).json()

    expect(data).toEqual({ entrenamiento: null })
    expect(errors[0].extensions).toEqual({ code: 'BAD_USER_INPUT' })
  })

  it('en modo "error del servidor" responde 500 con errors e INTERNAL_SERVER_ERROR', async () => {
    guardarModoSimulacion(MODOS.errorServidor)

    const respuesta = await consultar('1')

    expect(respuesta.status).toBe(500)
    expect(await respuesta.json()).toEqual({
      errors: [
        {
          message: expect.stringMatching(/servidor/),
          extensions: { code: 'INTERNAL_SERVER_ERROR' },
        },
      ],
    })
  })

  it('en modo "sin conexión" la petición falla como un error de red', async () => {
    guardarModoSimulacion(MODOS.sinConexion)

    await expect(consultar('1')).rejects.toThrow(TypeError)
  })

  it.each([MODOS.errorServidor, MODOS.sinConexion, MODOS.sinRespuesta])(
    'con la falla "%s" activa, un entrenamiento inexistente o un id inválido responde su error',
    async (modo) => {
      guardarModoSimulacion(modo)

      const inexistente = await consultar('99')
      expect(inexistente.status).toBe(200)
      expect((await inexistente.json()).errors[0].extensions).toEqual({ code: 'NOT_FOUND' })

      const invalido = await (await consultar('abc')).json()
      expect(invalido.errors[0].extensions).toEqual({ code: 'BAD_USER_INPUT' })
    },
  )
})

describe('esPeticionDeLaApi', () => {
  it.each([
    `${API}/entrenamientos`,
    `${API}/entrenamientos/7`,
    `${API}`,
    ENDPOINT_GRAPHQL,
    `http://localhost${API}/otro?x=1`,
  ])('%s es de la API', (url) => {
    expect(esPeticionDeLaApi(url)).toBe(true)
  })

  it.each(['/src/main.jsx', '/favicon.svg', '/apis', '/graphql/otro', 'https://otro.sitio/api/entrenamientos'])(
    '%s no es de la API',
    (url) => {
      expect(esPeticionDeLaApi(url)).toBe(false)
    },
  )
})
