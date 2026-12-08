import {
  calcularCalorias,
  CATEGORIAS,
  esCategoria,
  esNivel,
  filtrarEntrenamientos,
  normalizarCategoria,
  OPCIONES_CATEGORIA,
  PESO_REFERENCIA_KG,
  textoResultadoFiltro,
  TODAS,
} from './entrenamientos.js'

const LISTA = [
  { id: 1, titulo: 'Caminata rápida', categoria: 'cardio' },
  { id: 2, titulo: 'Core', categoria: 'fuerza' },
  { id: 3, titulo: 'Tabata', categoria: 'hiit' },
  { id: 4, titulo: 'Trote continuo', categoria: 'cardio' },
]

describe('categorías y niveles', () => {
  it('el filtro ofrece "Todas" y luego las cuatro categorías', () => {
    expect(OPCIONES_CATEGORIA.map((opcion) => opcion.etiqueta)).toEqual([
      'Todas',
      'Cardio',
      'Fuerza',
      'HIIT',
      'Flexibilidad',
    ])
  })

  it.each([
    ['cardio', true],
    ['flexibilidad', true],
    ['Cardio', false],
    ['natacion', false],
    [undefined, false],
  ])('esCategoria(%j) es %s', (valor, esperado) => {
    expect(esCategoria(valor)).toBe(esperado)
  })

  it.each([
    ['principiante', true],
    ['avanzado', true],
    ['experto', false],
    [null, false],
  ])('esNivel(%j) es %s', (valor, esperado) => {
    expect(esNivel(valor)).toBe(esperado)
  })
})

describe('normalizarCategoria', () => {
  it('una categoría conocida se mantiene', () => {
    expect(normalizarCategoria('hiit')).toBe(CATEGORIAS.hiit)
  })

  it.each([null, undefined, '', 'natacion', 'TODAS'])('%j se trata como "todas"', (valor) => {
    expect(normalizarCategoria(valor)).toBe(TODAS)
  })
})

describe('filtrarEntrenamientos', () => {
  it('con una categoría deja solo sus entrenamientos, en el mismo orden', () => {
    expect(filtrarEntrenamientos(LISTA, 'cardio').map((entrenamiento) => entrenamiento.id)).toEqual([1, 4])
  })

  it('con "todas" o un valor desconocido devuelve la misma lista', () => {
    expect(filtrarEntrenamientos(LISTA, TODAS)).toBe(LISTA)
    expect(filtrarEntrenamientos(LISTA, 'natacion')).toBe(LISTA)
  })

  it('una categoría sin entrenamientos da una lista vacía', () => {
    expect(filtrarEntrenamientos(LISTA, 'flexibilidad')).toEqual([])
  })

  it('no modifica la lista original', () => {
    const copia = [...LISTA]
    filtrarEntrenamientos(LISTA, 'fuerza')
    expect(LISTA).toEqual(copia)
  })
})

describe('textoResultadoFiltro', () => {
  it('usa el plural según el total', () => {
    expect(textoResultadoFiltro(3, 11)).toBe('Mostrando 3 de 11 entrenamientos')
    expect(textoResultadoFiltro(1, 1)).toBe('Mostrando 1 de 1 entrenamiento')
  })
})

describe('calcularCalorias', () => {
  it('aplica MET × 3,5 × peso ÷ 200 por minuto con el peso de referencia de 70 kg', () => {
    expect(PESO_REFERENCIA_KG).toBe(70)
    // 8,5 × 3,5 × 70 ÷ 200 = 10,4125 kcal/min × 30 min = 312,375
    expect(calcularCalorias(8.5, 30)).toBe(312)
  })

  it('redondea a kcal enteras', () => {
    // 2,3 × 3,5 × 70 ÷ 200 × 15 = 42,2625
    expect(calcularCalorias(2.3, 15)).toBe(42)
    // 5,5 × 3,5 × 70 ÷ 200 × 30 = 202,125
    expect(calcularCalorias(5.5, 30)).toBe(202)
  })

  it('acepta otro peso corporal', () => {
    // 4 × 3,5 × 100 ÷ 200 × 10 = 70
    expect(calcularCalorias(4, 10, 100)).toBe(70)
  })
})
