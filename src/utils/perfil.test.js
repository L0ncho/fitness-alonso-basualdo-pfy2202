import { definirGlobal } from '../test/globales.js'
import { borrarPeso, CLAVE_PESO, convertirPeso, esPesoValido, guardarPeso, leerPeso } from './perfil.js'

// Como en Chrome con "No se permite guardar datos": leer window.localStorage lanza SecurityError.
// El setup restaura el almacenamiento de jsdom después de cada prueba
function bloquearLocalStorage() {
  definirGlobal('localStorage', {
    get() {
      throw new DOMException('Access is denied for this document.', 'SecurityError')
    },
  })
}

describe('esPesoValido', () => {
  it.each([30, 70, 72.5, 72.1, 300])('%s kg es válido', (peso) => {
    expect(esPesoValido(peso)).toBe(true)
  })

  it.each([29.9, 300.1, 70.25, 0, -70, Number.NaN, Infinity, '70', null])('%s no es válido', (peso) => {
    expect(esPesoValido(peso)).toBe(false)
  })
})

describe('convertirPeso', () => {
  it.each([
    ['72', 72],
    ['72,5', 72.5],
    ['72.5', 72.5],
    [' 80 ', 80],
  ])('"%s" → %s', (texto, esperado) => {
    expect(convertirPeso(texto)).toBe(esperado)
  })

  it.each(['', 'abc', '72,55', '72kg', '-70', '1e2', '20', '350', '72,'])('"%s" no es un peso válido', (texto) => {
    expect(convertirPeso(texto)).toBeNull()
  })
})

describe('peso guardado en localStorage', () => {
  it('sin peso guardado devuelve null', () => {
    expect(leerPeso()).toBeNull()
  })

  it('guarda, lee y borra el peso', () => {
    expect(guardarPeso(72.5)).toBe(true)
    expect(localStorage.getItem(CLAVE_PESO)).toBe('72.5')
    expect(leerPeso()).toBe(72.5)

    expect(borrarPeso()).toBe(true)
    expect(leerPeso()).toBeNull()
  })

  it('no guarda un peso inválido', () => {
    expect(guardarPeso(500)).toBe(false)
    expect(localStorage.getItem(CLAVE_PESO)).toBeNull()
  })

  it.each(['abc', '500', ''])('un valor guardado inválido (%j) se ignora', (guardado) => {
    localStorage.setItem(CLAVE_PESO, guardado)
    expect(leerPeso()).toBeNull()
  })

  it('con el almacenamiento bloqueado, leer da null y guardar o borrar devuelven false', () => {
    bloquearLocalStorage()

    expect(leerPeso()).toBeNull()
    expect(guardarPeso(72)).toBe(false)
    expect(borrarPeso()).toBe(false)
  })
})
