// Tema claro u oscuro en el navegador real: la elección se guarda en localStorage y el script que
// vite.config.js inserta en el <head> del build la aplica al recargar. La clave y los valores del
// tema se importan de src/utils/tema.js, su única fuente

import { CLAVE_TEMA, TEMAS } from '../../src/utils/tema.js'

// El botón dice el tema al que se cambia: "Modo oscuro" en el claro y "Modo claro" en el oscuro
function verificarTema(tema) {
  cy.findByRole('button', { name: tema === TEMAS.oscuro ? 'Modo claro' : 'Modo oscuro' }).should('be.visible')
  cy.document().its('documentElement').should('have.attr', 'data-tema', tema)
}

describe('Tema de la interfaz', () => {
  it('cambia al modo oscuro, lo mantiene al recargar y al navegar, y vuelve al claro', () => {
    // Sin una elección guardada, el tema inicial sigue la preferencia del sistema
    // (prefers-color-scheme) y la prueba no partiría igual en todos los equipos. Se guarda "claro"
    // antes de cargar la página para partir siempre del mismo tema
    cy.visit('/', {
      onBeforeLoad(ventana) {
        ventana.localStorage.setItem(CLAVE_TEMA, TEMAS.claro)
      },
    })
    verificarTema(TEMAS.claro)

    cy.findByRole('button', { name: 'Modo oscuro' }).click()
    verificarTema(TEMAS.oscuro)

    cy.reload()
    verificarTema(TEMAS.oscuro)

    cy.findByRole('navigation', { name: 'Navegación principal' }).findByRole('link', { name: 'Mi plan' }).click()
    cy.findByRole('heading', { level: 1, name: 'Mi plan' }).should('be.visible')
    verificarTema(TEMAS.oscuro)

    cy.findByRole('button', { name: 'Modo claro' }).click()
    verificarTema(TEMAS.claro)
  })
})
