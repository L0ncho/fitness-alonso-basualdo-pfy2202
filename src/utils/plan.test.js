import { definirGlobal } from '../test/globales.js'
import {
  agregarAlPlan,
  CLAVE_PLAN,
  estaEnPlan,
  fechaIsoLocal,
  guardarPlan,
  leerPlan,
  quitarDelPlan,
  registrarSesion,
  resumenProgreso,
} from './plan.js'

// Datos del detalle de un entrenamiento, tal como llegan de la API (con campos que el plan no guarda)
const SALTO = {
  id: 3,
  titulo: 'Salto de cuerda',
  categoria: 'cardio',
  nivel: 'intermedio',
  duracionMinutos: 15,
  descripcion: 'Series cortas.',
  calorias: 217,
  ejercicios: [],
}
const CORE = { ...SALTO, id: 6, titulo: 'Core', categoria: 'fuerza', duracionMinutos: 20, calorias: 69 }

describe('cambios en el plan', () => {
  it('agregar guarda solo los datos que muestra el plan, sin sesiones', () => {
    expect(agregarAlPlan([], SALTO)).toEqual([
      { id: 3, titulo: 'Salto de cuerda', categoria: 'cardio', duracionMinutos: 15, calorias: 217, sesiones: [] },
    ])
  })

  it('agregar un entrenamiento que ya está no cambia el plan', () => {
    const plan = agregarAlPlan([], SALTO)
    expect(agregarAlPlan(plan, SALTO)).toBe(plan)
    expect(estaEnPlan(plan, 3)).toBe(true)
    expect(estaEnPlan(plan, 6)).toBe(false)
  })

  it('registrar una sesión agrega la fecha solo a ese entrenamiento, también dos veces el mismo día', () => {
    let plan = agregarAlPlan(agregarAlPlan([], SALTO), CORE)
    plan = registrarSesion(plan, 3, '2026-12-08')
    plan = registrarSesion(plan, 3, '2026-12-08')

    expect(plan[0].sesiones).toEqual(['2026-12-08', '2026-12-08'])
    expect(plan[1].sesiones).toEqual([])
  })

  it('quitar deja el resto del plan', () => {
    const plan = agregarAlPlan(agregarAlPlan([], SALTO), CORE)
    expect(quitarDelPlan(plan, 3).map((entrada) => entrada.id)).toEqual([6])
  })

  it('ningún cambio modifica la lista original', () => {
    const plan = agregarAlPlan([], SALTO)
    const copia = structuredClone(plan)

    agregarAlPlan(plan, CORE)
    registrarSesion(plan, 3, '2026-12-08')
    quitarDelPlan(plan, 3)

    expect(plan).toEqual(copia)
  })
})

describe('resumenProgreso', () => {
  it('con el plan vacío todo es cero', () => {
    expect(resumenProgreso([])).toEqual({ entrenamientos: 0, sesiones: 0, minutos: 0, calorias: 0 })
  })

  it('suma minutos y calorías por cada sesión realizada', () => {
    let plan = agregarAlPlan(agregarAlPlan([], SALTO), CORE)
    plan = registrarSesion(plan, 3, '2026-12-08')
    plan = registrarSesion(plan, 3, '2026-12-09')
    plan = registrarSesion(plan, 6, '2026-12-09')

    // 2 × 15 + 20 = 50 minutos; 2 × 217 + 69 = 503 kcal
    expect(resumenProgreso(plan)).toEqual({ entrenamientos: 2, sesiones: 3, minutos: 50, calorias: 503 })
  })
})

describe('guardado en localStorage', () => {
  it('sin plan guardado parte vacío, sin aviso', () => {
    expect(leerPlan()).toEqual({ plan: [], invalido: false })
  })

  it('guarda y vuelve a leer el mismo plan', () => {
    const plan = registrarSesion(agregarAlPlan([], SALTO), 3, '2026-12-08')

    expect(guardarPlan(plan)).toBe(true)
    expect(JSON.parse(localStorage.getItem(CLAVE_PLAN))).toEqual(plan)
    expect(leerPlan()).toEqual({ plan, invalido: false })
  })

  it.each([
    ['no es JSON', '[{"id": 3,'],
    ['no tiene la forma esperada', JSON.stringify([{ id: 3, titulo: 'Salto de cuerda' }])],
    ['es un objeto y no una lista', JSON.stringify({ id: 3 })],
  ])('si lo guardado %s, parte vacío y lo marca como inválido', (_caso, guardado) => {
    localStorage.setItem(CLAVE_PLAN, guardado)
    expect(leerPlan()).toEqual({ plan: [], invalido: true })
  })

  it('con el almacenamiento bloqueado, leer da un plan vacío y guardar devuelve false sin lanzar', () => {
    // Como en Chrome con "No se permite guardar datos": leer window.localStorage lanza
    // SecurityError. El setup restaura el almacenamiento de jsdom después de la prueba
    definirGlobal('localStorage', {
      get() {
        throw new DOMException('Access is denied for this document.', 'SecurityError')
      },
    })

    expect(leerPlan()).toEqual({ plan: [], invalido: false })
    expect(guardarPlan(agregarAlPlan([], SALTO))).toBe(false)
  })
})

describe('fechaIsoLocal', () => {
  it('usa el día local, con mes y día de dos dígitos', () => {
    expect(fechaIsoLocal(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
    expect(fechaIsoLocal(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31')
  })
})
