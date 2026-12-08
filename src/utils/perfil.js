import { ALMACENES, borrarAlmacenamiento, guardarAlmacenamiento, leerAlmacenamiento } from './almacenamiento.js'

// Peso corporal del usuario, opcional, para estimar las calorías. Se guarda solo en el
// localStorage de este navegador; sin peso guardado se usa el peso de referencia

// La clave lleva el prefijo del sitio porque otros sitios publicados en el mismo dominio
// comparten el localStorage
export const CLAVE_PESO = 'focus-peso'

export const PESO_MINIMO_KG = 30
export const PESO_MAXIMO_KG = 300

// Peso en kg entre el mínimo y el máximo, con un decimal como máximo. La comparación con
// tolerancia evita los errores de redondeo binario (72.1 × 10 = 721.0000000000001)
export function esPesoValido(valor) {
  return (
    typeof valor === 'number' &&
    Number.isFinite(valor) &&
    valor >= PESO_MINIMO_KG &&
    valor <= PESO_MAXIMO_KG &&
    Math.abs(valor * 10 - Math.round(valor * 10)) < 1e-9
  )
}

// Peso escrito por el usuario ("72", "72,5" o "72.5") convertido a número, o null si no es válido
export function convertirPeso(texto) {
  const limpio = String(texto).trim().replace(',', '.')
  if (!/^\d+(\.\d)?$/.test(limpio)) return null
  const peso = Number(limpio)
  return esPesoValido(peso) ? peso : null
}

// Peso guardado, o null si no hay, no es válido o el almacenamiento está bloqueado
export function leerPeso() {
  const guardado = leerAlmacenamiento(ALMACENES.local, CLAVE_PESO)
  if (guardado === null) return null
  const peso = Number(guardado)
  return esPesoValido(peso) ? peso : null
}

// Devuelve true si se guardó; false con el almacenamiento bloqueado o un peso inválido
export function guardarPeso(peso) {
  if (!esPesoValido(peso)) return false
  return guardarAlmacenamiento(ALMACENES.local, CLAVE_PESO, String(peso))
}

// Vuelve al peso de referencia. Devuelve true si se borró
export function borrarPeso() {
  return borrarAlmacenamiento(ALMACENES.local, CLAVE_PESO)
}
