// Rutas abiertas directamente en la barra de direcciones, recarga y botón Volver en el navegador
// real, con el build servido por vite preview. La prioridad del 404 sobre las fallas simuladas
// se prueba en Jest

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

function verificarEntrenamientoNoEncontrado(idTexto) {
  cy.findByRole('heading', { level: 1, name: 'Entrenamiento no encontrado' }).should('be.visible')
  cy.findByRole('alert').within(() => {
    cy.findByText('No encontrado').should('be.visible')
    cy.findByText(`No existe un entrenamiento con el id «${idTexto}».`).should('be.visible')
    cy.findByRole('link', { name: 'Ver todos los entrenamientos' }).should('be.visible')
    // Reintentar no arregla un entrenamiento que no existe
    cy.findByRole('button', { name: 'Reintentar' }).should('not.exist')
  })
}

describe('Rutas y navegación', () => {
  it('muestra entrenamiento no encontrado para un id inexistente o inválido, sin Reintentar', () => {
    // Inexistente: la API GraphQL responde NOT_FOUND
    cy.visit('/entrenamientos/999')
    verificarEntrenamientoNoEncontrado('999')

    // Inválido: no se consulta la API y se informa igual
    cy.visit('/entrenamientos/abc')
    verificarEntrenamientoNoEncontrado('abc')
  })

  it('muestra la página no encontrada y vuelve al inicio', () => {
    cy.visit('/cualquier-ruta')
    cy.findByRole('heading', { level: 1, name: 'Página no encontrada' }).should('be.visible')

    cy.findByRole('link', { name: 'Ir al inicio' }).click()

    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a Focus' }).should('be.visible')
    cy.location('pathname').should('eq', BASE)
  })

  it('del inicio al detalle de un entrenamiento, y Volver regresa al listado con el historial', () => {
    cy.visit('/')
    cy.findByRole('link', { name: 'Explorar entrenamientos' }).click()

    cy.findByRole('heading', { level: 1, name: 'Entrenamientos' }).should('be.visible')
    cy.findByRole('link', { name: 'Ver ejercicios de Salto de cuerda' }).click()

    cy.findByRole('heading', { level: 1, name: 'Salto de cuerda' }).should('be.visible')
    cy.title().should('eq', 'Salto de cuerda | Focus')
    cy.location('pathname').should('eq', `${BASE}entrenamientos/3`)
    // Ejercicios y calorías llegan de la API GraphQL simulada
    cy.findByRole('region', { name: 'Ejercicios' }).within(() => {
      cy.findByRole('heading', { level: 3, name: 'Salto con ambos pies' }).should('be.visible')
      cy.findByText('5 × 1 min').should('be.visible')
    })
    cy.findByRole('complementary', { name: 'Resumen' }).findByText('217 kcal').should('be.visible')

    cy.findByRole('button', { name: 'Volver' }).click()

    cy.findByText('Mostrando 11 de 11 entrenamientos').should('be.visible')
    cy.location('pathname').should('eq', `${BASE}entrenamientos`)
  })

  it('carga un entrenamiento al entrar directo y al recargar, y Volver lleva al listado', () => {
    cy.visit('/entrenamientos/3')
    cy.findByRole('heading', { level: 1, name: 'Salto de cuerda' }).should('be.visible')

    cy.reload()
    cy.findByRole('heading', { level: 1, name: 'Salto de cuerda' }).should('be.visible')

    // Sin historial dentro del sitio, Volver usa la ruta de respaldo (el listado)
    cy.findByRole('button', { name: 'Volver' }).click()

    cy.findByRole('heading', { level: 1, name: 'Entrenamientos' }).should('be.visible')
    cy.location('pathname').should('eq', `${BASE}entrenamientos`)
  })
})
