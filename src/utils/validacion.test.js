import { validarDetalleEntrenamiento, validarListadoEntrenamientos, validarPlanGuardado } from './validacion.js'

const ENTRENAMIENTO = {
  id: 1,
  titulo: 'Caminata rápida',
  categoria: 'cardio',
  nivel: 'principiante',
  duracionMinutos: 30,
  descripcion: 'Caminata a paso enérgico.',
}

const POR_REPETICIONES = {
  id: 401,
  nombre: 'Press de banca',
  series: 4,
  repeticiones: 10,
  duracionSegundos: null,
  descansoSegundos: 90,
  indicacion: 'Con control.',
}

const POR_TIEMPO = { ...POR_REPETICIONES, id: 601, nombre: 'Plancha', repeticiones: null, duracionSegundos: 40 }

const DETALLE = { ...ENTRENAMIENTO, met: 5.5, calorias: 202, ejercicios: [POR_REPETICIONES, POR_TIEMPO] }

describe('validarListadoEntrenamientos', () => {
  it('acepta una lista válida, también vacía', () => {
    expect(validarListadoEntrenamientos([ENTRENAMIENTO, { ...ENTRENAMIENTO, id: 2 }])).toBe(true)
    expect(validarListadoEntrenamientos([])).toBe(true)
  })

  it('ignora los campos extra, como __typename', () => {
    expect(validarListadoEntrenamientos([{ ...ENTRENAMIENTO, __typename: 'Entrenamiento', extra: 1 }])).toBe(true)
  })

  it.each([
    ['no es una lista', { ...ENTRENAMIENTO }],
    ['es null', null],
    ['un id en texto', [{ ...ENTRENAMIENTO, id: '1' }]],
    ['un id cero', [{ ...ENTRENAMIENTO, id: 0 }]],
    ['sin título', [{ ...ENTRENAMIENTO, titulo: undefined }]],
    ['una categoría desconocida', [{ ...ENTRENAMIENTO, categoria: 'natacion' }]],
    ['un nivel desconocido', [{ ...ENTRENAMIENTO, nivel: 'experto' }]],
    ['una duración decimal', [{ ...ENTRENAMIENTO, duracionMinutos: 30.5 }]],
    ['una duración cero', [{ ...ENTRENAMIENTO, duracionMinutos: 0 }]],
    ['un elemento null', [ENTRENAMIENTO, null]],
  ])('rechaza una respuesta con %s', (_caso, datos) => {
    expect(validarListadoEntrenamientos(datos)).toBe(false)
  })
})

describe('validarDetalleEntrenamiento', () => {
  it('acepta un entrenamiento con ejercicios por repeticiones y por tiempo', () => {
    expect(validarDetalleEntrenamiento(DETALLE)).toBe(true)
  })

  it('acepta un entrenamiento sin ejercicios y un descanso de 0 s', () => {
    expect(validarDetalleEntrenamiento({ ...DETALLE, ejercicios: [] })).toBe(true)
    expect(validarDetalleEntrenamiento({ ...DETALLE, ejercicios: [{ ...POR_TIEMPO, descansoSegundos: 0 }] })).toBe(
      true,
    )
  })

  it.each([
    ['null', null],
    ['una lista', [DETALLE]],
    ['sin MET', { ...DETALLE, met: undefined }],
    ['un MET cero', { ...DETALLE, met: 0 }],
    ['calorías negativas', { ...DETALLE, calorias: -1 }],
    ['calorías en texto', { ...DETALLE, calorias: '202' }],
    ['ejercicios null', { ...DETALLE, ejercicios: null }],
    ['un ejercicio sin nombre', { ...DETALLE, ejercicios: [{ ...POR_TIEMPO, nombre: null }] }],
    ['un ejercicio con cero series', { ...DETALLE, ejercicios: [{ ...POR_TIEMPO, series: 0 }] }],
    ['un ejercicio con repeticiones y duración', { ...DETALLE, ejercicios: [{ ...POR_REPETICIONES, duracionSegundos: 30 }] }],
    ['un ejercicio sin repeticiones ni duración', { ...DETALLE, ejercicios: [{ ...POR_REPETICIONES, repeticiones: null }] }],
    ['un descanso negativo', { ...DETALLE, ejercicios: [{ ...POR_TIEMPO, descansoSegundos: -10 }] }],
    ['un campo del listado inválido', { ...DETALLE, categoria: 'natacion' }],
  ])('rechaza un detalle con %s', (_caso, datos) => {
    expect(validarDetalleEntrenamiento(datos)).toBe(false)
  })
})

describe('validarPlanGuardado', () => {
  const ENTRADA = {
    id: 3,
    titulo: 'Salto de cuerda',
    categoria: 'cardio',
    duracionMinutos: 15,
    met: 11.8,
    sesiones: ['2026-12-08', '2026-12-10'],
  }

  it('acepta un plan válido, también vacío o con entradas sin sesiones', () => {
    expect(validarPlanGuardado([ENTRADA])).toBe(true)
    expect(validarPlanGuardado([])).toBe(true)
    expect(validarPlanGuardado([{ ...ENTRADA, sesiones: [] }])).toBe(true)
  })

  it.each([
    ['no es una lista', { ...ENTRADA }],
    ['un id repetido', [ENTRADA, { ...ENTRADA }]],
    ['sesiones null', [{ ...ENTRADA, sesiones: null }]],
    ['una fecha con hora', [{ ...ENTRADA, sesiones: ['2026-12-08T10:00:00Z'] }]],
    ['una fecha que no existe', [{ ...ENTRADA, sesiones: ['2026-02-30'] }]],
    ['una fecha en otro formato', [{ ...ENTRADA, sesiones: ['08-12-2026'] }]],
    ['el MET en texto', [{ ...ENTRADA, met: '11.8' }]],
    ['sin MET (un plan guardado con otra forma)', [{ ...ENTRADA, met: undefined }]],
    ['una categoría desconocida', [{ ...ENTRADA, categoria: 'natacion' }]],
  ])('rechaza un plan con %s', (_caso, plan) => {
    expect(validarPlanGuardado(plan)).toBe(false)
  })
})
