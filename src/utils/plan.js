import { ALMACENES, guardarAlmacenamiento, leerAlmacenamiento } from './almacenamiento.js'
import { validarPlanGuardado } from './validacion.js'

// Mi plan: los entrenamientos que el usuario eligió y las fechas de las sesiones que registró.
// Se guarda en localStorage como JSON. Cada entrada copia los datos que muestra la página del
// plan (título, categoría, duración y calorías), así el plan se ve sin consultar la API.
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

// Agrega un entrenamiento (con sus calorías, desde el detalle) sin sesiones. Si ya estaba, no
// cambia nada
export function agregarAlPlan(plan, { id, titulo, categoria, duracionMinutos, calorias }) {
  if (estaEnPlan(plan, id)) return plan
  return [...plan, { id, titulo, categoria, duracionMinutos, calorias, sesiones: [] }]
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

// Totales del plan: entrenamientos, sesiones realizadas, minutos y calorías acumuladas
export function resumenProgreso(plan) {
  return plan.reduce(
    (resumen, { duracionMinutos, calorias, sesiones }) => ({
      entrenamientos: resumen.entrenamientos + 1,
      sesiones: resumen.sesiones + sesiones.length,
      minutos: resumen.minutos + duracionMinutos * sesiones.length,
      calorias: resumen.calorias + calorias * sesiones.length,
    }),
    { entrenamientos: 0, sesiones: 0, minutos: 0, calorias: 0 },
  )
}

// Fecha ISO sin hora del día local del usuario (no UTC): una sesión registrada a las 23:00 en
// Chile queda en ese día y no en el siguiente
export function fechaIsoLocal(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}
