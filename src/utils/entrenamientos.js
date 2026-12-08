// Categorías, niveles y calorías de los entrenamientos, y el filtro del listado por categoría

export const CATEGORIAS = {
  cardio: 'cardio',
  fuerza: 'fuerza',
  hiit: 'hiit',
  flexibilidad: 'flexibilidad',
}

export const ETIQUETAS_CATEGORIA = {
  [CATEGORIAS.cardio]: 'Cardio',
  [CATEGORIAS.fuerza]: 'Fuerza',
  [CATEGORIAS.hiit]: 'HIIT',
  [CATEGORIAS.flexibilidad]: 'Flexibilidad',
}

export const NIVELES = {
  principiante: 'principiante',
  intermedio: 'intermedio',
  avanzado: 'avanzado',
}

export const ETIQUETAS_NIVEL = {
  [NIVELES.principiante]: 'Principiante',
  [NIVELES.intermedio]: 'Intermedio',
  [NIVELES.avanzado]: 'Avanzado',
}

// Valor del filtro que muestra todas las categorías
export const TODAS = 'todas'

export const OPCIONES_CATEGORIA = [
  { valor: TODAS, etiqueta: 'Todas' },
  ...Object.values(CATEGORIAS).map((valor) => ({ valor, etiqueta: ETIQUETAS_CATEGORIA[valor] })),
]

const categoriasValidas = new Set(Object.values(CATEGORIAS))
const nivelesValidos = new Set(Object.values(NIVELES))

export function esCategoria(valor) {
  return categoriasValidas.has(valor)
}

export function esNivel(valor) {
  return nivelesValidos.has(valor)
}

// Categoría desde el parámetro de la URL: un valor ausente o desconocido se trata como "todas"
export function normalizarCategoria(valor) {
  return esCategoria(valor) ? valor : TODAS
}

// Entrenamientos de la categoría (sin modificar la lista original)
export function filtrarEntrenamientos(entrenamientos, categoria) {
  const normalizada = normalizarCategoria(categoria)
  if (normalizada === TODAS) return entrenamientos
  return entrenamientos.filter((entrenamiento) => entrenamiento.categoria === normalizada)
}

// Texto del resultado del filtro: "Mostrando 3 de 11 entrenamientos"
export function textoResultadoFiltro(mostrados, total) {
  return `Mostrando ${mostrados} de ${total} ${total === 1 ? 'entrenamiento' : 'entrenamientos'}`
}

// Peso corporal de referencia para estimar las calorías, el mismo para todos los entrenamientos
export const PESO_REFERENCIA_KG = 70

// Calorías estimadas con la fórmula de gasto energético por MET:
// kcal por minuto = MET × 3,5 × peso (kg) ÷ 200. El MET de cada entrenamiento sale del
// Compendium of Physical Activities (2024); el resultado se redondea a kcal enteras
export function calcularCalorias(met, minutos, pesoKg = PESO_REFERENCIA_KG) {
  return Math.round(((met * 3.5 * pesoKg) / 200) * minutos)
}
