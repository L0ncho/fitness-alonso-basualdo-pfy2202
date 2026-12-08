import { ALMACENES, guardarAlmacenamiento, leerAlmacenamiento } from './almacenamiento.js'
import { calcularCalorias } from './entrenamientos.js'
import { validarPlanGuardado } from './validacion.js'

// Mi plan: los entrenamientos que el usuario eligió y las fechas de las sesiones que registró.
// Se guarda en localStorage como JSON. Cada entrada copia los datos que necesita la página del
// plan (título, categoría, duración y MET), así el plan se ve sin consultar la API. Las calorías
// no se guardan: se calculan con el MET y el peso vigente del usuario.
// Las funciones que cambian el plan devuelven una lista nueva y no modifican la original

// La clave lleva el prefijo del sitio porque otros sitios publicados en el mismo dominio
// comparten el localStorage
export const CLAVE_PLAN = 'focus-plan'

// Plan guardado: { plan, invalido }. Sin plan guardado o con el almacenamiento bloqueado, la lista
// está vacía. Si lo guardado no es JSON o no tiene la forma esperada, también se parte de una
// lista vacía e invalido es true, para que la vista lo avise
export function leerPlan() {
  const guardado = leerAlmacenamiento(ALMACENES.local, CLAVE_PLAN)
  if (guardado === null) return { plan: [], invalido: false }

  try {
    const plan = JSON.parse(guardado)
    return validarPlanGuardado(plan) ? { plan, invalido: false } : { plan: [], invalido: true }
  } catch {
    return { plan: [], invalido: true }
  }
}

// Devuelve true si se guardó; false con el almacenamiento bloqueado o lleno
export function guardarPlan(plan) {
  return guardarAlmacenamiento(ALMACENES.local, CLAVE_PLAN, JSON.stringify(plan))
}

export function estaEnPlan(plan, id) {
  return plan.some((entrada) => entrada.id === id)
}

// Agrega un entrenamiento (desde el detalle, que trae su MET) sin sesiones. Si ya estaba, no
// cambia nada
export function agregarAlPlan(plan, { id, titulo, categoria, duracionMinutos, met }) {
  if (estaEnPlan(plan, id)) return plan
  return [...plan, { id, titulo, categoria, duracionMinutos, met, sesiones: [] }]
}

export function quitarDelPlan(plan, id) {
  return plan.filter((entrada) => entrada.id !== id)
}

// Registra una sesión realizada en la fecha indicada (ISO sin hora). Se permite más de una sesión
// el mismo día
export function registrarSesion(plan, id, fechaIso) {
  return plan.map((entrada) =>
    entrada.id === id ? { ...entrada, sesiones: [...entrada.sesiones, fechaIso] } : entrada,
  )
}

// Calorías estimadas de una sesión del entrenamiento para el peso indicado
export function caloriasPorSesion({ met, duracionMinutos }, pesoKg) {
  return calcularCalorias(met, duracionMinutos, pesoKg)
}

// Totales del plan: sesiones realizadas, minutos y calorías acumuladas (con el peso indicado)
export function resumenProgreso(plan, pesoKg) {
  return plan.reduce(
    (resumen, entrada) => ({
      sesiones: resumen.sesiones + entrada.sesiones.length,
      minutos: resumen.minutos + entrada.duracionMinutos * entrada.sesiones.length,
      calorias: resumen.calorias + caloriasPorSesion(entrada, pesoKg) * entrada.sesiones.length,
    }),
    { sesiones: 0, minutos: 0, calorias: 0 },
  )
}

// Meta semanal de la Organización Mundial de la Salud para adultos: al menos 150 minutos de
// actividad física moderada, o 75 de vigorosa; un minuto vigoroso equivale a dos moderados
export const META_SEMANAL_MINUTOS = 150

export const INTENSIDADES = {
  ligera: 'ligera',
  moderada: 'moderada',
  vigorosa: 'vigorosa',
}

// Intensidad según el MET, con los cortes habituales del Compendium y la OMS: menos de 3 es
// ligera, de 3 a menos de 6 es moderada y desde 6 es vigorosa
export function intensidad(met) {
  if (met < 3) return INTENSIDADES.ligera
  return met < 6 ? INTENSIDADES.moderada : INTENSIDADES.vigorosa
}

// Minutos moderados equivalentes de una sesión: la actividad ligera no suma a la meta
const FACTOR_META = {
  [INTENSIDADES.ligera]: 0,
  [INTENSIDADES.moderada]: 1,
  [INTENSIDADES.vigorosa]: 2,
}

// Lunes (inicio de la semana) de la fecha indicada, en el día local
function lunesDe(fecha) {
  const lunes = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate())
  // getDay(): 0 es domingo; la semana va de lunes a domingo
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7))
  return lunes
}

// Minutos de la semana actual (lunes a domingo de "hoy") que suman a la meta de la OMS
export function minutosMetaSemana(plan, hoy) {
  const lunes = lunesDe(hoy)
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6)
  const desde = fechaIsoLocal(lunes)
  const hasta = fechaIsoLocal(domingo)

  return plan.reduce((total, entrada) => {
    const sesionesSemana = entrada.sesiones.filter((fecha) => fecha >= desde && fecha <= hasta).length
    return total + sesionesSemana * entrada.duracionMinutos * FACTOR_META[intensidad(entrada.met)]
  }, 0)
}

// Fecha ISO sin hora del día local del usuario (no UTC): una sesión registrada a las 23:00 en
// Chile queda en ese día y no en el siguiente
export function fechaIsoLocal(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}
