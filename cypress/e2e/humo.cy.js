// Prueba de humo de la configuración E2E: Cypress llega al build servido con vite preview, la base
// del sitio coincide con baseUrl y la API simulada (MSW) responde en el navegador.
// No reemplaza a las pruebas de los flujos

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

describe('Configuración de Cypress', () => {
  it('muestra la página de inicio al visitar la raíz del sitio', () => {
    cy.visit('/')
    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a Focus' }).should('be.visible')
  })

  it('abre una ruta interna dentro de la base del sitio', () => {
    cy.visit('/entrenamientos')
    cy.findByRole('heading', { level: 1, name: 'Entrenamientos' }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}entrenamientos`)
  })

  it('muestra los entrenamientos que entrega la API simulada en el navegador', () => {
    cy.visit('/entrenamientos')
    cy.findByText('Mostrando 11 de 11 entrenamientos').should('be.visible')
  })
})
