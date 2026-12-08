import {
  formatearCalorias,
  formatearDuracion,
  formatearFecha,
  formatearPeso,
  formatearSegundos,
  formatearSeries,
  formatearSesiones,
} from './formato.js'

describe('formatearFecha', () => {
  it('muestra la fecha ISO en español, sin correrla por la zona horaria', () => {
    expect(formatearFecha('2026-12-15')).toBe('mar, 15 dic 2026')
    expect(formatearFecha('2027-01-01')).toBe('vie, 1 ene 2027')
  })
})

describe('formatearDuracion', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [125, '2 h 5 min'],
    [180, '3 h'],
  ])('%i minutos → "%s"', (minutos, esperado) => {
    expect(formatearDuracion(minutos)).toBe(esperado)
  })
})

describe('formatearSegundos', () => {
  it.each([
    [45, '45 s'],
    [60, '1 min'],
    [90, '1 min 30 s'],
    [1200, '20 min'],
  ])('%i segundos → "%s"', (segundos, esperado) => {
    expect(formatearSegundos(segundos)).toBe(esperado)
  })
})

describe('formatearCalorias', () => {
  it('agrega la unidad y separa los miles', () => {
    expect(formatearCalorias(217)).toBe('217 kcal')
    expect(formatearCalorias(1234)).toBe('1.234 kcal')
  })
})

describe('formatearPeso', () => {
  it('usa coma decimal y la unidad', () => {
    expect(formatearPeso(70)).toBe('70 kg')
    expect(formatearPeso(72.5)).toBe('72,5 kg')
  })
})

describe('formatearSeries', () => {
  it('por repeticiones', () => {
    expect(formatearSeries(4, 10, null)).toBe('4 × 10 repeticiones')
    expect(formatearSeries(1, 1, null)).toBe('1 × 1 repetición')
  })

  it('por tiempo', () => {
    expect(formatearSeries(3, null, 40)).toBe('3 × 40 s')
    expect(formatearSeries(1, null, 1200)).toBe('1 × 20 min')
  })
})

describe('formatearSesiones', () => {
  it('usa el plural según la cantidad', () => {
    expect(formatearSesiones(0)).toBe('0 sesiones')
    expect(formatearSesiones(1)).toBe('1 sesión')
    expect(formatearSesiones(3)).toBe('3 sesiones')
  })
})
