// Los formateadores se crean una sola vez: construir un Intl en cada llamada es costoso
const formatoNumero = new Intl.NumberFormat('es-CL')

// Las fechas sin hora ("2026-12-15") se interpretan en UTC; se formatean también en UTC
// para que la zona horaria del navegador no las corra un día
const formatoFecha = new Intl.DateTimeFormat('es-CL', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

// Fecha ISO sin hora: "2026-12-15" → "mar, 15 dic 2026"
export function formatearFecha(fechaIso) {
  return formatoFecha.format(new Date(fechaIso))
}

// Duración en minutos: 125 → "2 h 5 min", 180 → "3 h", 45 → "45 min"
export function formatearDuracion(minutos) {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto} min`
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`
}

// Tiempo en segundos: 45 → "45 s", 120 → "2 min", 90 → "1 min 30 s"
export function formatearSegundos(segundos) {
  const minutos = Math.floor(segundos / 60)
  const resto = segundos % 60
  if (minutos === 0) return `${resto} s`
  return resto === 0 ? `${minutos} min` : `${minutos} min ${resto} s`
}

// Calorías: 1234 → "1.234 kcal"
export function formatearCalorias(calorias) {
  return `${formatoNumero.format(calorias)} kcal`
}

// Peso en kg con coma decimal: 72.5 → "72,5 kg", 70 → "70 kg"
export function formatearPeso(peso) {
  return `${formatoNumero.format(peso)} kg`
}

// Series de un ejercicio, por repeticiones o por tiempo:
// (4, 10, null) → "4 × 10 repeticiones", (3, null, 40) → "3 × 40 s", (1, null, 1200) → "1 × 20 min"
export function formatearSeries(series, repeticiones, duracionSegundos) {
  const porSerie =
    repeticiones === null
      ? formatearSegundos(duracionSegundos)
      : `${repeticiones} ${repeticiones === 1 ? 'repetición' : 'repeticiones'}`
  return `${series} × ${porSerie}`
}

// Sesiones registradas: 1 → "1 sesión", 3 → "3 sesiones"
export function formatearSesiones(cantidad) {
  return cantidad === 1 ? '1 sesión' : `${cantidad} sesiones`
}
