import { useState } from 'react'
import { ahora } from '../services/reloj.js'
import {
  agregarAlPlan,
  estaEnPlan,
  fechaIsoLocal,
  guardarPlan,
  leerPlan,
  quitarDelPlan,
  registrarSesion,
} from '../utils/plan.js'

// Mi plan guardado en localStorage: { plan, invalido, sinGuardar, estaEnPlan, agregar, quitar,
// registrarSesionHoy }.
// - invalido: lo guardado estaba dañado y se partió de un plan vacío (la vista lo avisa).
// - sinGuardar: el último cambio no se pudo guardar (almacenamiento bloqueado o lleno). El
//   cambio se ve igual durante la visita, pero se perderá al cerrar la página.
// Cada cambio se guarda al instante, así el plan sobrevive a la recarga
export function usePlan() {
  const [estado, setEstado] = useState(() => ({ ...leerPlan(), sinGuardar: false }))

  function actualizar(siguiente) {
    const guardado = guardarPlan(siguiente)
    setEstado((anterior) => ({ ...anterior, plan: siguiente, sinGuardar: !guardado }))
  }

  return {
    plan: estado.plan,
    invalido: estado.invalido,
    sinGuardar: estado.sinGuardar,
    estaEnPlan: (id) => estaEnPlan(estado.plan, id),
    agregar: (entrenamiento) => actualizar(agregarAlPlan(estado.plan, entrenamiento)),
    quitar: (id) => actualizar(quitarDelPlan(estado.plan, id)),
    registrarSesionHoy: (id) => actualizar(registrarSesion(estado.plan, id, fechaIsoLocal(new Date(ahora())))),
  }
}
