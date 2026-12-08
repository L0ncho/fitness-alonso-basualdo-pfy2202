// Filtro del listado por categoría en el navegador real: el filtro vive en la URL (?categoria=),
// sobrevive a la recarga y no agrega entradas al historial. Las variantes del filtro (categoría
// desconocida, categoría sin entrenamientos) se prueban en Jest

// Ruta de la base del sitio, tomada de baseUrl para no repetirla
const BASE = new URL(Cypress.config('baseUrl')).pathname

// Entrenamientos de src/mocks/datos.js según su categoría
const CARDIO = ['Caminata rápida', 'Trote continuo', 'Salto de cuerda']
const FUERZA = ['Fuerza de tren superior', 'Fuerza de tren inferior', 'Core', 'Peso corporal en casa']

// Cada opción del filtro es un radio oculto dentro de su label: el usuario hace clic en el texto
function elegirCategoria(categoria) {
  cy.findByRole('group', { name: 'Filtrar por categoría' }).findByText(categoria).click()
  cy.findByRole('radio', { name: categoria }).should('be.checked')
}

function verificarEntrenamientosVisibles(titulos) {
  titulos.forEach((titulo) => {
    cy.findByRole('heading', { level: 2, name: titulo }).should('be.visible')
  })
}

describe('Filtro por categoría', () => {
  it('filtra por categoría y conserva el filtro en la URL al recargar', () => {
    cy.visit('/entrenamientos')
    cy.findByText('Mostrando 11 de 11 entrenamientos').should('be.visible')

    elegirCategoria('Cardio')
    cy.findByText('Mostrando 3 de 11 entrenamientos').should('be.visible')
    verificarEntrenamientosVisibles(CARDIO)
    cy.findByRole('heading', { level: 2, name: 'Core' }).should('not.exist')
    cy.location('search').should('eq', '?categoria=cardio')

    cy.reload()

    cy.findByText('Mostrando 3 de 11 entrenamientos').should('be.visible')
    cy.findByRole('radio', { name: 'Cardio' }).should('be.checked')
    verificarEntrenamientosVisibles(CARDIO)

    elegirCategoria('Fuerza')
    cy.findByText('Mostrando 4 de 11 entrenamientos').should('be.visible')
    verificarEntrenamientosVisibles(FUERZA)
    cy.findByRole('heading', { level: 2, name: 'Salto de cuerda' }).should('not.exist')
    cy.location('search').should('eq', '?categoria=fuerza')

    elegirCategoria('Todas')
    cy.findByText('Mostrando 11 de 11 entrenamientos').should('be.visible')
    verificarEntrenamientosVisibles([...CARDIO, ...FUERZA])
    cy.location('search').should('eq', '')
  })

  it('cambiar el filtro no agrega entradas al historial del navegador', () => {
    cy.visit('/')
    cy.findByRole('link', { name: 'Explorar entrenamientos' }).click()
    cy.findByText('Mostrando 11 de 11 entrenamientos').should('be.visible')

    elegirCategoria('Cardio')
    cy.location('search').should('eq', '?categoria=cardio')
    elegirCategoria('HIIT')
    cy.location('search').should('eq', '?categoria=hiit')

    // El filtro reemplaza la entrada actual: Atrás vuelve a la página anterior, no al filtro anterior
    cy.go('back')
    cy.findByRole('heading', { level: 1, name: 'Te damos la bienvenida a Focus' }).should('be.visible')
    cy.location('pathname').should('eq', BASE)

    // Adelante vuelve al listado con el último filtro elegido
    cy.go('forward')
    cy.findByText('Mostrando 2 de 11 entrenamientos').should('be.visible')
    cy.findByRole('radio', { name: 'HIIT' }).should('be.checked')
    cy.location('pathname').should('eq', `${BASE}entrenamientos`)
    cy.location('search').should('eq', '?categoria=hiit')
  })
})
