# Focus · Seguimiento de entrenamientos

[![Integración continua](https://github.com/L0ncho/fitness-alonso-basualdo-pfy2202/actions/workflows/ci.yml/badge.svg)](https://github.com/L0ncho/fitness-alonso-basualdo-pfy2202/actions)

Aplicación de una sola página (SPA) en React para seguir planes de ejercicio. El usuario explora los entrenamientos disponibles (API REST simulada), abre uno para ver sus ejercicios, repeticiones y calorías estimadas (API GraphQL simulada), lo agrega a **Mi plan** y registra las sesiones que realiza, con su avance hacia la meta semanal de actividad física. Ambas APIs se simulan con MSW (Mock Service Worker) en el navegador, con demoras realistas y errores que se pueden provocar desde la interfaz.

- **Sitio publicado:** https://l0ncho.github.io/fitness-alonso-basualdo-pfy2202/
- **Repositorio:** https://github.com/L0ncho/fitness-alonso-basualdo-pfy2202

## Revisión rápida

Un recorrido por el sitio publicado para ver sus funciones en unos minutos. Conviene abrir las herramientas de desarrollo del navegador en la pestaña *Network* para ver las peticiones. El selector **"Simulación de la API"** está en el pie de página.

1. **REST:** desde Inicio, pulsa **Explorar entrenamientos**. Se piden los 11 entrenamientos con una sola petición `GET …/api/entrenamientos`, respondida por el Service Worker. Cada tarjeta muestra título, categoría, nivel y duración.
2. **Filtro:** elige **Cardio**. Se muestran 3 entrenamientos, el texto dice "Mostrando 3 de 11 entrenamientos" y la URL queda con `?categoria=cardio`, sin nuevas peticiones. Al recargar, el filtro se mantiene.
3. **GraphQL:** abre **Salto de cuerda → Ver ejercicios**. Una sola petición `POST …/graphql` trae el entrenamiento, sus ejercicios (series por repeticiones o por tiempo, descanso e indicación) y las calorías estimadas: **217 kcal** para una persona de 70 kg. Pulsa **Volver** y entra de nuevo: no hay una segunda petición (caché de Apollo).
4. **Mi plan:** pulsa **Agregar a mi plan** y luego **Ir a mi plan**. Pulsa **Registrar sesión de hoy**: el progreso muestra 1 sesión, 15 minutos, 217 kcal y la meta semanal en **30 de 150 min** (el salto de cuerda es vigoroso y cuenta doble). Recarga: el plan sigue ahí, guardado en el navegador.
5. **Peso:** en Mi plan, pulsa **Indicar mi peso**, escribe `90` y guarda. Las calorías del plan pasan a 279 kcal. Abre de nuevo Salto de cuerda: la consulta GraphQL pide `calorias(pesoKg: 90)` y el resumen dice "para tu peso (90 kg)".
6. **Errores:** elige **Error del servidor (500)** en el selector y abre **Core**. Aparece "Error del servidor" con **Reintentar** y un enlace a los entrenamientos. Vuelve a **Normal**, pulsa **Reintentar** y los datos llegan sin salir de la página. Con **Sin respuesta**, a los 15 s aparece "Tiempo agotado".
7. **No encontrado y 404:** abre `/entrenamientos/99` (inexistente según la API) y `/entrenamientos/abc` (id inválido: no hace ninguna petición). Ambos muestran "Entrenamiento no encontrado", sin Reintentar. `/cualquier-cosa` muestra "Página no encontrada". Recarga estando en `/entrenamientos/3`: la página carga igual gracias al `404.html` que genera el build.
8. **Tema:** pulsa **Modo oscuro** en el encabezado (negro carbón con verde lima). El botón pasa a decir **Modo claro** y la elección se mantiene al recargar.

## Qué incluye y dónde verlo

| Tema | Qué incluye | Dónde verlo |
| --- | --- | --- |
| Interfaz responsiva | Inicio → Entrenamientos → Entrenamiento → Mi plan, avisos para cada estado, diseño de 360 px a escritorio, tema claro y oscuro | [Detalle](docs/funcionalidades.md#interfaz-responsiva) · [`Layout.jsx`](src/components/Layout.jsx), [`MiPlan.jsx`](src/pages/MiPlan.jsx), [`index.css`](src/index.css) |
| API REST simulada | `GET /api/entrenamientos` con cliente HTTP propio: caché por URL que vence a los 5 minutos, tiempo límite de 15 s, validación de la respuesta y cancelación | [Detalle](docs/funcionalidades.md#api-rest-simulada) · [`handlers.js`](src/mocks/handlers.js), [`clienteHttp.js`](src/services/clienteHttp.js), [`Entrenamientos.jsx`](src/pages/Entrenamientos.jsx) |
| API GraphQL simulada | Una consulta con el entrenamiento, sus ejercicios y las calorías para el peso indicado (argumento `pesoKg`); Apollo Client con caché normalizada | [Detalle](docs/funcionalidades.md#api-graphql-simulada) · [`handlers.js`](src/mocks/handlers.js), [`consultas.js`](src/services/consultas.js), [`useDetalleEntrenamiento.js`](src/hooks/useDetalleEntrenamiento.js) |
| Mi plan | Agregar entrenamientos, registrar sesiones, progreso, meta semanal de la OMS y peso opcional, guardados en el navegador | [Detalle](docs/funcionalidades.md#mi-plan) · [`plan.js`](src/utils/plan.js), [`usePlan.js`](src/hooks/usePlan.js), [`perfil.js`](src/utils/perfil.js) |
| Navegación | React Router con carga diferida, Volver seguro, filtro en la URL, página 404 y recarga en rutas internas | [Detalle](docs/funcionalidades.md#navegación) · [`AppRoutes.jsx`](src/routes/AppRoutes.jsx), [`useVolver.js`](src/hooks/useVolver.js) |
| Organización y estado | Capas separadas, componentes y funciones compartidos, estado derivado, estado en la URL y en `localStorage` | [Detalle](docs/funcionalidades.md#organización-y-estado) · [estructura](#estructura) |
| Publicación en GitHub Pages | Base de la subcarpeta, `404.html` y worker de MSW registrado con la base | [Detalle](docs/funcionalidades.md#publicación-en-github-pages) · [`vite.config.js`](vite.config.js), [`package.json`](package.json) |
| Pruebas y calidad | 513 pruebas con Jest, React Testing Library y MSW (98,83 % de statements); 14 pruebas end-to-end con Cypress sobre el build; ESLint con reglas propias; integración continua con lint, Jest y Cypress | [Detalle](docs/funcionalidades.md#pruebas-y-calidad) · [pruebas](docs/pruebas.md), [`cypress/e2e`](cypress/e2e), [`ci.yml`](.github/workflows/ci.yml) |

## Alcance

- **Sin cuentas:** no hay registro ni inicio de sesión. El plan y el peso se guardan solo en el `localStorage` de este navegador: no salen del dispositivo ni se comparten con otros navegadores. La página Mi plan lo indica.
- **Calorías estimadas:** se calculan con la intensidad de cada actividad (MET) del *Compendium of Physical Activities* y el peso del usuario, o 70 kg si no lo indica. Son una estimación, no una medición.
- **Meta semanal:** sigue la recomendación de la OMS para adultos (150 minutos semanales de actividad moderada; la vigorosa cuenta doble). La actividad ligera se registra, pero no suma a la meta.
- **Sin recomendaciones personalizadas:** la aplicación no sugiere rutinas según el peso ni da indicaciones médicas.
- **Datos simulados:** los entrenamientos y ejercicios son de ejemplo y la API responde desde el navegador.

## Stack

| Herramienta | Versión | Uso |
| --- | --- | --- |
| React | 19.3 | Interfaz |
| React Router | 8.5 (paquete `react-router`) | Rutas en modo declarativo con `BrowserRouter` |
| Vite | 8.3 | Servidor de desarrollo y compilación |
| Tailwind CSS | 4.3 (con `@tailwindcss/vite`) | Estilos, sin `tailwind.config.js` ni PostCSS |
| MSW | 2.15 | API REST y GraphQL simuladas en el navegador |
| Apollo Client | 4.3 (con `graphql` 16.15 y `rxjs` 7.8) | Consultas GraphQL y caché normalizada |
| Jest | 30.5 (con `babel-jest` y `jest-fixed-jsdom`) | Ejecutor de pruebas, temporizadores falsos y cobertura |
| React Testing Library | 16.3 (con `user-event` 14.6 y `jest-dom` 8.0) | Pruebas de la interfaz desde la perspectiva del usuario |
| MSW (en pruebas) | 2.15 (`msw/node`) | Los mismos manejadores REST y GraphQL responden en las pruebas |
| Cypress | 15.21 (con `@testing-library/cypress` 10.1) | Pruebas end-to-end en un navegador real contra el build servido con `vite preview` |
| ESLint | 10.14 (con `eslint-plugin-cypress` 7.2) | Revisión del código, con reglas por entorno y reglas propias |
| GitHub Actions | — | Integración continua: lint, Jest con cobertura y Cypress en cada push y pull request |
| gh-pages | 6.3 | Publicación de `dist` en la rama `gh-pages` |

## Requisitos y comandos

El proyecto usa **Node 24**, fijado en [`.nvmrc`](.nvmrc) (`nvm use`), la misma versión que usa la integración continua. La versión mínima sale de los `engines` de las dependencias: Vite 8.3 pide `^20.19.0 || >=22.12.0`, ESLint 10.14 `^20.19.0 || ^22.13.0 || >=24`, Cypress 15.21 `^20.1.0 || ^22.0.0 || >=24.0.0` y React Router 8.5 `>=22.22.0`. En resumen: **Node 22.22 o superior dentro de la serie 22, o Node 24 en adelante**.

```bash
npm install           # instala las dependencias
npm run dev           # servidor de desarrollo (base "/")
npm run lint          # revisión del código con ESLint
npm test              # ejecuta las 513 pruebas automatizadas con Jest
npm run test:coverage # ejecuta las pruebas con reporte de cobertura (coverage/) y falla si baja del umbral
npm run test:e2e      # compila, sirve el build y ejecuta las 14 pruebas E2E de Cypress sin interfaz (igual que en CI)
npm run cypress:open  # compila, sirve el build y abre el panel interactivo de Cypress
npm run build         # compilación en dist/ (base "/fitness-alonso-basualdo-pfy2202/")
npm run preview       # sirve dist/ con la misma base que GitHub Pages
npm run deploy        # compila y publica dist/ en la rama gh-pages
```

Cobertura actual: **98,83 %** de statements, **96,83 %** de branches, **98,8 %** de functions y **99,51 %** de lines (umbral: 90 % y 80 % en branches). Detalle en [pruebas](docs/pruebas.md#cobertura).

## Estructura

```
src/
  config/       nombre y eslogan (sitio.js); tiempo límite y vigencia de la caché (api.js); base del sitio desde import.meta.env (entorno.js)
  mocks/        datos.js (solo datos), handlers.js (REST y GraphQL), browser.js, simulacion.js
  services/     cliente HTTP con caché, servicio de entrenamientos, cliente Apollo, consultas GraphQL, tiempo límite y reloj
  hooks/        useConsulta, useEntrenamientos, useDetalleEntrenamiento, usePlan, usePeso, useVolver
  routes/       AppRoutes.jsx
  pages/        Inicio, Entrenamientos, Entrenamiento, MiPlan, NoEncontrado
  components/   comunes (Layout, Boton, Aviso…), entrenamientos/, entrenamiento/ y plan/
  utils/        funciones puras: entrenamientos, plan, perfil, validacion, errores, formato, almacenamiento, tema, ids, mock, vigencia, consulta
  styles/       clases de Tailwind compartidas
  test/         setup de Jest, servidor MSW compartido y utilidades de las pruebas
cypress/
  e2e/          pruebas end-to-end (*.cy.js), una por flujo o grupo de flujos
  support/      carga de las consultas de @testing-library/cypress
scripts/        e2e.js: sirve el build con vite preview y ejecuta Cypress (test:e2e y cypress:open)
docs/           documentación técnica
.github/
  workflows/    ci.yml: integración continua (lint, Jest y Cypress)
.vscode/        settings.json: ESLint corrige los problemas al guardar
.nvmrc          versión de Node del proyecto y de CI
```

## Documentación

- [Funcionalidades](docs/funcionalidades.md): qué incluye el sitio, dónde está en el código y cómo comprobarlo.
- [API simulada](docs/api-simulada.md): endpoints REST y GraphQL, cálculo de calorías, modos de simulación y datos.
- [REST frente a GraphQL](docs/rest-vs-graphql.md): comparación aplicada a Focus.
- [Decisiones técnicas](docs/decisiones-tecnicas.md): reutilización, capa de datos, Mi plan, accesibilidad, pruebas, linting e integración continua.
- [Pruebas](docs/pruebas.md): herramientas, estrategia por capas, cobertura, pruebas E2E, integración continua, matriz de navegadores y errores corregidos.
- [Diagramas](docs/diagramas.md): arquitectura, flujos, pruebas e integración continua en Mermaid.
