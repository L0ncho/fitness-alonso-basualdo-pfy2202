import { obtenerJson } from './clienteHttp.js'
import { validarListadoEntrenamientos } from '../utils/validacion.js'

// Ruta del listado de entrenamientos, relativa a la base de la API. Es también la clave de la
// caché del cliente
export const RUTA_ENTRENAMIENTOS = '/entrenamientos'

// Recurso del listado: la ruta junto con su validador, definidos en un solo lugar. Lo usan
// useEntrenamientos (vía useConsulta) y obtenerEntrenamientos, así ningún punto de entrada pide
// la ruta sin validar la respuesta
export const RECURSO_ENTRENAMIENTOS = { ruta: RUTA_ENTRENAMIENTOS, validar: validarListadoEntrenamientos }

// Listado de entrenamientos con su título, duración, categoría y nivel.
// Opciones del cliente HTTP: signal (cancelación) y forzar (ignorar la caché)
export function obtenerEntrenamientos(opciones) {
  return obtenerJson(RECURSO_ENTRENAMIENTOS.ruta, { ...opciones, validar: RECURSO_ENTRENAMIENTOS.validar })
}
