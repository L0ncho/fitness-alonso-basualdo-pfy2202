import { definirGlobal } from '../test/globales.js'
import {
  agregarAlPlan,
  caloriasPorSesion,
  CLAVE_PLAN,
  estaEnPlan,
  fechaIsoLocal,
  guardarPlan,
  intensidad,
  INTENSIDADES,
  leerPlan,
  minutosMetaSemana,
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
  met: 11.8,
  calorias: 217,
  ejercicios: [],
}
const CORE = { ...SALTO, id: 6, titulo: 'Core', categoria: 'fuerza', duracionMinutos: 20, met: 2.8, calorias: 69 }
const CAMINATA = { ...SALTO, id: 1, titulo: 'Caminata rápida', duracionMinutos: 30, met: 5.5, calorias: 202 }

describe('cambios en el plan', () => {
  it('agregar guarda solo los datos que necesita el plan, sin sesiones ni calorías', () => {
    expect(agregarAlPlan([], SALTO)).toEqual([
      { id: 3, titulo: 'Salto de cuerda', categoria: 'cardio', duracionMinutos: 15, met: 11.8, sesiones: [] },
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

describe('calorías y progreso', () => {
  it('las calorías de una sesión dependen del peso', () => {
    const [entrada] = agregarAlPlan([], SALTO)
    expect(caloriasPorSesion(entrada, 70)).toBe(217)
    // 11,8 × 3,5 × 90 ÷ 200 × 15 = 278,775
    expect(caloriasPorSesion(entrada, 90)).toBe(279)
  })

  it('con el plan vacío todo es cero', () => {
    expect(resumenProgreso([], 70)).toEqual({ sesiones: 0, minutos: 0, calorias: 0 })
  })

  it('suma minutos y calorías por cada sesión realizada, con el peso indicado', () => {
    let plan = agregarAlPlan(agregarAlPlan([], SALTO), CORE)
    plan = registrarSesion(plan, 3, '2026-12-08')
    plan = registrarSesion(plan, 3, '2026-12-09')
    plan = registrarSesion(plan, 6, '2026-12-09')

    // 2 × 15 + 20 = 50 minutos; 2 × 217 + 69 = 503 kcal con 70 kg
    expect(resumenProgreso(plan, 70)).toEqual({ sesiones: 3, minutos: 50, calorias: 503 })
    // Con 90 kg: 2 × 279 + 88 (2,8 × 3,5 × 90 ÷ 200 × 20 = 88,2)
    expect(resumenProgreso(plan, 90).calorias).toBe(646)
  })
})

describe('intensidad', () => {
  it.each([
    [2.3, INTENSIDADES.ligera],
    [2.99, INTENSIDADES.ligera],
    [3, INTENSIDADES.moderada],
    [5.5, INTENSIDADES.moderada],
    [6, INTENSIDADES.vigorosa],
    [11.8, INTENSIDADES.vigorosa],
  ])('MET %s es %s', (met, esperada) => {
    expect(intensidad(met)).toBe(esperada)
  })
})

describe('minutosMetaSemana', () => {
  // Miércoles 9 de diciembre de 2026: la semana va del lunes 7 al domingo 13
  const HOY = new Date(2026, 11, 9, 10, 0)

  function planCon(sesionesPorEntrenamiento) {
    return sesionesPorEntrenamiento.map(([entrenamiento, sesiones]) => ({
      ...agregarAlPlan([], entrenamiento)[0],
      sesiones,
    }))
  }

  it('sin sesiones esta semana son 0 minutos', () => {
    expect(minutosMetaSemana(planCon([[CAMINATA, ['2026-12-06']]]), HOY)).toBe(0)
  })

  it('cuenta las sesiones del lunes al domingo de la semana actual, y nada fuera de ella', () => {
    const plan = planCon([[CAMINATA, ['2026-12-06', '2026-12-07', '2026-12-13', '2026-12-14']]])
    // Moderada: 2 sesiones de 30 min dentro de la semana
    expect(minutosMetaSemana(plan, HOY)).toBe(60)
  })

  it('la actividad vigorosa cuenta doble y la ligera no suma', () => {
    const plan = planCon([
      [SALTO, ['2026-12-08']],
      [CAMINATA, ['2026-12-09']],
      [CORE, ['2026-12-09', '2026-12-10']],
    ])
    // Salto (vigorosa): 15 × 2 = 30; caminata (moderada): 30; core (ligera): 0
    expect(minutosMetaSemana(plan, HOY)).toBe(60)
  })

  it('un domingo pertenece a la semana que empezó el lunes anterior', () => {
    const domingo = new Date(2026, 11, 13, 22, 0)
    expect(minutosMetaSemana(planCon([[CAMINATA, ['2026-12-07', '2026-12-14']]]), domingo)).toBe(30)
  })

  it('funciona en una semana que cruza de un mes a otro', () => {
    // Jueves 31 de diciembre de 2026: semana del lunes 28 de diciembre al domingo 3 de enero
    const finDeAnio = new Date(2026, 11, 31, 12, 0)
    const plan = planCon([[CAMINATA, ['2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04']]])
    expect(minutosMetaSemana(plan, finDeAnio)).toBe(60)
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
