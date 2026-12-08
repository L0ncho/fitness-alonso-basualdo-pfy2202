// Flujo principal de Mi plan en el navegador real: agregar un entrenamiento desde su detalle
// (GraphQL), registrar sesiones y comprobar que todo sigue ahí al recargar, porque se guarda en
// el localStorage de este navegador. Los cálculos (calorías, meta semanal, semanas que cruzan
// de mes) y los problemas de almacenamiento se prueban en Jest.
// Cypress parte cada prueba con el localStorage vacío (aislamiento de pruebas activo)

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

function irAMiPlan() {
  cy.findByRole('navigation', { name: 'Navegación principal' }).findByRole('link', { name: 'Mi plan' }).click()
  cy.findByRole('heading', { level: 1, name: 'Mi plan' }).should('be.visible')
}

// Valor (dd) de un dato (dt) del progreso
function valorProgreso(termino) {
  return cy.findByRole('region', { name: 'Tu progreso' }).findByText(termino).next()
}

describe('Mi plan', () => {
  it('agrega un entrenamiento, registra una sesión, la conserva al recargar y lo quita', () => {
    cy.visit('/mi-plan')
    cy.findByText('Tu plan está vacío').should('be.visible')

    cy.visit('/entrenamientos/3')
    cy.findByRole('heading', { level: 1, name: 'Salto de cuerda' }).should('be.visible')
    cy.findByRole('complementary', { name: 'Resumen' }).within(() => {
      cy.findByRole('button', { name: 'Agregar a mi plan' }).click()
      cy.findByText('Está en tu plan.').should('be.visible')
      cy.findByRole('link', { name: 'Ir a mi plan' }).click()
    })

    cy.location('pathname').should('eq', `${BASE}mi-plan`)
    cy.findByRole('heading', { level: 2, name: 'Salto de cuerda' }).should('be.visible')
    cy.findByText('0 sesiones').should('be.visible')

    cy.findByRole('button', { name: 'Registrar sesión de hoy de Salto de cuerda' }).click()
    cy.findByText('1 sesión').should('be.visible')
    valorProgreso('Sesiones realizadas').should('have.text', '1')
    valorProgreso('Tiempo entrenado').should('have.text', '15 min')
    // Salto de cuerda es vigoroso (MET 11,8): sus 15 minutos cuentan doble para la meta de la OMS
    cy.findByText(/de 150 min esta semana/).should('contain.text', '30 de 150 min esta semana')

    cy.reload()

    cy.findByRole('heading', { level: 2, name: 'Salto de cuerda' }).should('be.visible')
    cy.findByText('1 sesión').should('be.visible')
    valorProgreso('Sesiones realizadas').should('have.text', '1')

    cy.findByRole('button', { name: 'Quitar del plan Salto de cuerda' }).click()
    cy.findByRole('group', { name: 'Confirmar quitar Salto de cuerda' })
      .findByRole('button', { name: 'Sí, quitar' })
      .click()

    cy.findByText('Tu plan está vacío').should('be.visible')
    cy.reload()
    cy.findByText('Tu plan está vacío').should('be.visible')
  })

  it('el peso guardado en Mi plan se usa para las calorías del detalle y se mantiene al recargar', () => {
    cy.visit('/mi-plan')
    cy.findByRole('button', { name: 'Indicar mi peso' }).click()
    cy.findByRole('textbox', { name: 'Peso (kg)' }).type('90')
    cy.findByRole('button', { name: 'Guardar' }).click()
    cy.findByRole('button', { name: 'Cambiar' }).should('be.visible')
    cy.findByText('Tu peso').next().should('have.text', '90 kg')

    cy.reload()
    cy.findByText('Tu peso').next().should('have.text', '90 kg')

    // La API GraphQL calcula las calorías para 90 kg: 11,8 × 3,5 × 90 ÷ 200 × 15 ≈ 279 kcal
    cy.visit('/entrenamientos/3')
    cy.findByRole('complementary', { name: 'Resumen' }).within(() => {
      cy.findByText('279 kcal').should('be.visible')
      cy.findByText(/para tu peso \(90 kg\)/).should('be.visible')
    })

    irAMiPlan()
    cy.findByRole('button', { name: 'Cambiar' }).click()
    cy.findByRole('button', { name: 'Usar 70 kg' }).click()
    cy.findByText('Tu peso').next().should('contain.text', '70 kg (referencia)')
  })
})
