import { delay, graphql, http, HttpResponse } from 'msw'
import { ejercicios, entrenamientos } from './datos.js'
import { leerModoSimulacion, MODOS } from './simulacion.js'
import { BASE_URL } from '../config/entorno.js'
import { calcularCalorias, PESO_REFERENCIA_KG } from '../utils/entrenamientos.js'
import { convertirEntero } from '../utils/ids.js'
import { esPesoValido } from '../utils/perfil.js'

// Rutas relativas a la base del sitio, para que funcionen también en GitHub Pages
export const API = `${BASE_URL}api`
export const ENDPOINT_GRAPHQL = `${BASE_URL}graphql`

// Si la URL es de la API simulada (api/... o graphql, en el mismo origen y bajo la base del sitio).
// browser.js lo usa para advertir en la consola cuando una de ellas no tiene manejador
export function esPeticionDeLaApi(url) {
  const { origin, pathname } = new URL(url, location.href)
  if (origin !== location.origin) return false
  return pathname === API || pathname.startsWith(`${API}/`) || pathname === ENDPOINT_GRAPHQL
}

const DEMORA_MINIMA = 400
const DEMORA_MAXIMA = 900
export const DEMORA_LENTA = 4000

const MENSAJE_ERROR_SERVIDOR = 'El servidor tuvo un problema. Intenta nuevamente en unos momentos.'

function demoraNormal() {
  return DEMORA_MINIMA + Math.floor(Math.random() * (DEMORA_MAXIMA - DEMORA_MINIMA + 1))
}

// Simulación de la red, común a REST y GraphQL: lee el modo del selector del pie, espera la
// demora que corresponde y devuelve el modo. Cada API arma después su propia respuesta de falla.
// En el modo "sin respuesta" la espera nunca termina: el cliente la corta con su tiempo límite.
// modo permite simular la red sin falla (solo la demora normal) aunque haya una activa
export async function esperarRed(modo = leerModoSimulacion()) {
  if (modo === MODOS.sinRespuesta) await delay('infinite')
  await delay(modo === MODOS.lenta ? DEMORA_LENTA : demoraNormal())
  return modo
}

// Respuesta REST para los modos de falla; null si la petición debe responderse normal
export function respuestaFallaRest(modo) {
  if (modo === MODOS.sinConexion) {
    return HttpResponse.error()
  }
  if (modo === MODOS.errorServidor) {
    return HttpResponse.json({ mensaje: MENSAJE_ERROR_SERVIDOR }, { status: 500 })
  }
  return null
}

// Respuesta GraphQL para los modos de falla; null si la petición debe responderse normal.
// El error del servidor es un 500 con el arreglo errors y su extensions.code
export function respuestaFallaGraphql(modo) {
  if (modo === MODOS.sinConexion) {
    return HttpResponse.error()
  }
  if (modo === MODOS.errorServidor) {
    return HttpResponse.json(
      {
        errors: [
          { message: MENSAJE_ERROR_SERVIDOR, extensions: { code: 'INTERNAL_SERVER_ERROR' } },
        ],
      },
      { status: 500 },
    )
  }
  return null
}

// 404 REST con cuerpo { mensaje }
export function noEncontrado(mensaje) {
  return HttpResponse.json({ mensaje }, { status: 404 })
}

// Esquema de la API GraphQL. Las consultas se ejecutan de verdad contra él: se responden solo
// los campos pedidos, se agrega __typename si se pide y los errores llevan path y extensions.
// El argumento id es ID (texto) para validarlo con convertirEntero; los ids de los tipos son
// enteros, igual que en la API REST
const ESQUEMA = `
  type Query {
    entrenamiento(id: ID!): Entrenamiento
  }

  type Entrenamiento {
    id: Int!
    titulo: String!
    "cardio, fuerza, hiit o flexibilidad"
    categoria: String!
    "principiante, intermedio o avanzado"
    nivel: String!
    duracionMinutos: Int!
    descripcion: String!
    "Intensidad de la actividad según el Compendium of Physical Activities (2024)"
    met: Float!
    "Calorías estimadas para el peso indicado (por defecto, el de referencia): MET × 3,5 × peso ÷ 200 × minutos"
    calorias(pesoKg: Float = ${PESO_REFERENCIA_KG}): Int!
    ejercicios: [Ejercicio!]!
  }

  type Ejercicio {
    id: Int!
    nombre: String!
    series: Int!
    "Repeticiones por serie; null si el ejercicio se mide por tiempo"
    repeticiones: Int
    "Duración de cada serie en segundos; null si el ejercicio se mide por repeticiones"
    duracionSegundos: Int
    descansoSegundos: Int!
    indicacion: String!
  }
`

// Resolutores de la raíz. Los ejercicios se resuelven solo si la consulta los pide
function crearRaiz(GraphQLError) {
  return {
    entrenamiento({ id: idTexto }) {
      const id = convertirEntero(idTexto)
      if (id === null) {
        throw new GraphQLError(`El id de entrenamiento «${idTexto}» no es válido.`, {
          extensions: { code: 'BAD_USER_INPUT' },
        })
      }

      const entrenamiento = entrenamientos.find((item) => item.id === id)
      if (!entrenamiento) {
        throw new GraphQLError(`No existe un entrenamiento con el id «${idTexto}».`, {
          extensions: { code: 'NOT_FOUND' },
        })
      }

      return {
        ...entrenamiento,
        // Campo con argumento: graphql-js llama a la función con los argumentos de la consulta
        calorias({ pesoKg }) {
          if (!esPesoValido(pesoKg)) {
            throw new GraphQLError(`El peso «${pesoKg}» no es válido.`, {
              extensions: { code: 'BAD_USER_INPUT' },
            })
          }
          return calcularCalorias(entrenamiento.met, entrenamiento.duracionMinutos, pesoKg)
        },
        ejercicios: () => ejercicios.filter((ejercicio) => ejercicio.entrenamientoId === id),
      }
    },
  }
}

// El ejecutor de GraphQL (graphql-js) se descarga recién con la primera consulta GraphQL:
// main.jsx espera a que inicie MSW antes de renderizar, y así ese peso no retrasa la primera
// carga de las páginas que no usan GraphQL. La promesa se guarda para cargarlo una sola vez
let ejecutorGraphql

function cargarEjecutorGraphql() {
  ejecutorGraphql ??= import('graphql').then(({ buildSchema, graphql: ejecutar, GraphQLError }) => {
    const schema = buildSchema(ESQUEMA)
    const rootValue = crearRaiz(GraphQLError)
    return (source, variableValues, operationName) =>
      ejecutar({ schema, source, rootValue, variableValues, operationName })
  })
  return ejecutorGraphql
}

// El listado REST entrega solo los campos que muestra la página de entrenamientos
function resumenEntrenamiento({ id, titulo, categoria, nivel, duracionMinutos, descripcion }) {
  return { id, titulo, categoria, nivel, duracionMinutos, descripcion }
}

export const handlers = [
  // Listado de entrenamientos con su título, duración, categoría y nivel
  http.get(`${API}/entrenamientos`, async () => {
    const falla = respuestaFallaRest(await esperarRed())
    if (falla) return falla

    return HttpResponse.json(entrenamientos.map(resumenEntrenamiento))
  }),

  // Endpoint GraphQL único: cualquier operación se ejecuta contra el esquema
  graphql.link(ENDPOINT_GRAPHQL).operation(async ({ query, variables, operationName }) => {
    // Un id inválido o un entrenamiento inexistente responde su error (BAD_USER_INPUT o
    // NOT_FOUND) aunque esté activa una falla simulada: la falla solo afecta a consultas que sí
    // existen
    const idInexistente =
      variables?.id !== undefined &&
      !entrenamientos.some((entrenamiento) => entrenamiento.id === convertirEntero(variables.id))
    const falla = respuestaFallaGraphql(await esperarRed(idInexistente ? MODOS.normal : undefined))
    if (falla) return falla

    const ejecutar = await cargarEjecutorGraphql()
    // Una consulta anónima llega con operationName vacío; graphql espera undefined
    const resultado = await ejecutar(query, variables, operationName || undefined)
    return HttpResponse.json(resultado)
  }),
]
