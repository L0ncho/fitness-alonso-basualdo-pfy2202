import { esCategoria, esNivel } from './entrenamientos.js'

// Validación de las respuestas de la API antes de guardarlas en caché y mostrarlas.
// Se revisan los campos que usan las vistas y su tipo; los campos extra (como __typename) se
// ignoran. Cada función devuelve true o false: los clientes convierten un false en un error
// "datos-incompletos", así una vista nunca recibe datos parciales

function esObjeto(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function esTexto(valor) {
  return typeof valor === 'string'
}

function esIdValido(valor) {
  return Number.isInteger(valor) && valor > 0
}

function esEnteroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0
}

function esEnteroNoNegativo(valor) {
  return Number.isInteger(valor) && valor >= 0
}

function esNumeroPositivo(valor) {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0
}

function esEnteroPositivoONulo(valor) {
  return valor === null || esEnteroPositivo(valor)
}

function esListaDe(valor, validarElemento) {
  return Array.isArray(valor) && valor.every(validarElemento)
}

// Revisa que objeto tenga cada campo del esquema con el tipo que corresponde
function cumpleEsquema(objeto, esquema) {
  return esObjeto(objeto) && Object.entries(esquema).every(([campo, validar]) => validar(objeto[campo]))
}

const ESQUEMA_ENTRENAMIENTO_LISTADO = {
  id: esIdValido,
  titulo: esTexto,
  categoria: esCategoria,
  nivel: esNivel,
  duracionMinutos: esEnteroPositivo,
  descripcion: esTexto,
}

const ESQUEMA_EJERCICIO = {
  id: esIdValido,
  nombre: esTexto,
  series: esEnteroPositivo,
  repeticiones: esEnteroPositivoONulo,
  duracionSegundos: esEnteroPositivoONulo,
  descansoSegundos: esEnteroNoNegativo,
  indicacion: esTexto,
}

// Un ejercicio se mide por repeticiones o por tiempo: exactamente uno de los dos tiene valor
function esEjercicioValido(ejercicio) {
  return (
    cumpleEsquema(ejercicio, ESQUEMA_EJERCICIO) &&
    (ejercicio.repeticiones === null) !== (ejercicio.duracionSegundos === null)
  )
}

const ESQUEMA_DETALLE_ENTRENAMIENTO = {
  ...ESQUEMA_ENTRENAMIENTO_LISTADO,
  met: esNumeroPositivo,
  calorias: esEnteroNoNegativo,
  ejercicios: (valor) => esListaDe(valor, esEjercicioValido),
}

// Fecha ISO sin hora ("2026-12-15") que corresponde a un día real
function esFechaIso(valor) {
  return (
    esTexto(valor) &&
    /^\d{4}-\d{2}-\d{2}$/.test(valor) &&
    new Date(`${valor}T00:00:00Z`).toISOString().startsWith(valor)
  )
}

const ESQUEMA_ENTRADA_PLAN = {
  id: esIdValido,
  titulo: esTexto,
  categoria: esCategoria,
  duracionMinutos: esEnteroPositivo,
  met: esNumeroPositivo,
  sesiones: (valor) => esListaDe(valor, esFechaIso),
}

// Listado REST de entrenamientos. Una lista vacía es válida; un solo entrenamiento inválido
// invalida todo
export function validarListadoEntrenamientos(datos) {
  return esListaDe(datos, (entrenamiento) => cumpleEsquema(entrenamiento, ESQUEMA_ENTRENAMIENTO_LISTADO))
}

// Entrenamiento de la consulta GraphQL DetalleEntrenamiento (data.entrenamiento), con sus
// ejercicios
export function validarDetalleEntrenamiento(entrenamiento) {
  return cumpleEsquema(entrenamiento, ESQUEMA_DETALLE_ENTRENAMIENTO)
}

// Plan guardado en localStorage (ya convertido desde JSON): una lista de entrenamientos sin ids
// repetidos, cada uno con las fechas de sus sesiones realizadas
export function validarPlanGuardado(plan) {
  return (
    esListaDe(plan, (entrada) => cumpleEsquema(entrada, ESQUEMA_ENTRADA_PLAN)) &&
    new Set(plan.map((entrada) => entrada.id)).size === plan.length
  )
}
