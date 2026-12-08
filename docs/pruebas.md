# Pruebas

## Resumen

| Capa | Herramientas | Cantidad | Resultado |
| --- | --- | --- | --- |
| Unitarias e integradas | Jest, React Testing Library, MSW | 513 pruebas en 37 archivos | Todas aprobadas |
| Cobertura | Jest | 98,83 % statements · 96,83 % branches · 98,8 % functions · 99,51 % lines | Sobre el umbral (90 % y 80 % en branches) |
| End-to-end | Cypress sobre el build | 14 pruebas en 6 archivos | Todas aprobadas |
| Linting | ESLint | Todo el proyecto | Sin errores ni advertencias |
| Integración continua | GitHub Actions | Lint, Jest y Cypress en cada push | Ver la insignia del README |
| Manual | Chrome y Safari | 15 casos en 3 navegadores | Todos aprobados el 08-12-2026 ([matriz](#matriz-de-pruebas-en-navegadores)) |

## Índice

- [Herramientas](#herramientas)
- [Estrategia por capas](#estrategia-por-capas)
- [Infraestructura de pruebas](#infraestructura-de-pruebas)
- [Archivos de prueba](#archivos-de-prueba)
- [Cobertura](#cobertura)
- [Pruebas end-to-end (Cypress)](#pruebas-end-to-end-cypress)
- [Integración continua](#integración-continua)
- [Matriz de pruebas en navegadores](#matriz-de-pruebas-en-navegadores)
- [Errores encontrados y corregidos](#errores-encontrados-y-corregidos)

## Herramientas

| Herramienta | Para qué |
| --- | --- |
| Jest 30 | Ejecutor, aserciones, temporizadores falsos y cobertura, en jsdom (`jest-fixed-jsdom`) |
| React Testing Library 16 | Renderizar componentes y páginas y buscarlos como el usuario: por rol, etiqueta o texto |
| user-event 14 | Clics, escritura y teclado como en un navegador |
| jest-dom 8 | Aserciones sobre el DOM (`toBeVisible`, `toHaveAccessibleName`…) |
| MSW 2 (`msw/node`) | Los manejadores reales de la API responden en las pruebas |
| Cypress 15.21 | Pruebas end-to-end en un navegador real |
| @testing-library/cypress | Las mismas consultas por rol y texto en Cypress |

## Estrategia por capas

La mayoría son pruebas rápidas de lógica y componentes; las de páginas recorren la aplicación con la API simulada; las E2E, pocas, cubren lo que solo existe en un navegador real.

| Capa | Qué se prueba | Ejemplos |
| --- | --- | --- |
| Lógica pura | Funciones sin React | Calorías por MET, meta semanal e intensidad, filtro, validación, peso, errores, formato |
| Servicios y API | Clientes contra los manejadores reales | Caché, tiempo límite, validación antes de la caché, argumento `pesoKg`, errores de Apollo |
| Componentes y hooks | Comportamiento aislado | Filtro con teclado, botón del tema, `useConsulta`, `useVolver` |
| Páginas | Flujos completos con la API simulada | Listado con filtro y errores, detalle con calorías según el peso, Mi plan con sesiones, meta y peso |
| End-to-end | El build en un navegador real | Service Worker, URL, recarga, historial, `localStorage` |

Cada página prueba su caso de éxito y sus casos de error: servidor caído, sin conexión, tiempo agotado, datos inválidos, entrenamiento inexistente, plan guardado dañado y almacenamiento bloqueado.

## Infraestructura de pruebas

- `src/test/configuracion.js`: setup común. Levanta el servidor MSW (una petición sin manejador hace fallar la prueba) y después de cada prueba limpia los manejadores agregados, el almacenamiento y las cachés REST y Apollo.
- `src/test/servidor.js`: servidor MSW único con los manejadores de la aplicación.
- `src/test/renderizar.jsx`: monta un componente o la aplicación completa dentro de un enrutador en memoria y `StrictMode`, y entrega `usuario` (user-event).
- `src/test/temporizadores.js`: temporizadores falsos que simulan solo la fecha, para la caché y la meta semanal.
- `src/test/globales.js`: reemplaza globales como `localStorage` (por ejemplo, para simular el almacenamiento bloqueado) y los restaura.

## Archivos de prueba

| Archivo | Pruebas | Qué cubre |
| --- | --- | --- |
| `mocks/handlers.test.js` | 53 | REST y GraphQL reales: campos, errores, modos de simulación, datos, calorías de los 11 entrenamientos y argumento `pesoKg` |
| `services/clienteApollo.test.js` | 40 | Caché normalizada, errores de Apollo, validación antes de la caché y vencimiento |
| `utils/errores.test.js` | 37 | Normalización de todos los tipos de error |
| `utils/validacion.test.js` | 37 | Listado, detalle (MET, ejercicios por repeticiones o tiempo) y plan guardado |
| `utils/perfil.test.js` | 34 | Validación y conversión del peso, guardado y almacenamiento bloqueado |
| `services/clienteHttp.test.js` | 29 | Caché por URL, tiempo límite, cancelación y errores HTTP |
| `utils/plan.test.js` | 26 | Cambios en el plan, calorías según el peso, intensidad y meta semanal (también semanas entre dos meses) |
| `utils/entrenamientos.test.js` | 24 | Categorías, niveles, filtro y fórmula de calorías |
| `utils/mock.test.js` | 22 | Estado del Service Worker y sus avisos |
| `pages/Entrenamiento.test.jsx` | 19 | Detalle, calorías según el peso, agregar al plan, inexistente, errores, tiempo límite y caché |
| `pages/MiPlan.test.jsx` | 19 | Plan vacío, sesiones, meta semanal, peso (abrir, guardar, cancelar, error), quitar y almacenamiento |
| `pages/Entrenamientos.test.jsx` | 16 | Listado, filtro en la URL, errores, tiempo límite, caché y cancelación |
| `utils/ids.test.js` | 18 | Conversión de ids de la URL |
| `utils/consulta.test.js` | 15 | Estado derivado de REST y GraphQL y política de caché |
| `utils/almacenamiento.test.js` | 14 | Leer, guardar y borrar con almacenamiento disponible, bloqueado o inexistente |
| `utils/formato.test.js` | 14 | Fechas, duraciones, calorías, peso y series |
| `services/entrenamientos.test.js` | 10 | Servicio del listado contra el manejador real |
| `hooks/useConsulta.test.jsx` | 8 | Hook de consultas REST |
| `services/tiempoLimite.test.js` | 8 | Tiempo límite de las peticiones |
| `utils/vigencia.test.js` | 8 | Vencimiento de la caché |
| `App.test.jsx` | 6 | Carga diferida de cada ruta y navegación |
| `components/AvisoErrorConsulta.test.jsx` | 6 | Aviso de cada tipo de error |
| `components/MockNoDisponible.test.jsx` | 6 | Aviso sin Service Worker |
| `components/Aviso.test.jsx` | 5 | Avisos informativos y de error |
| `components/BotonTema.test.jsx` | 5 | Texto según el tema, preferencia guardada y del sistema |
| `components/EstadoConsulta.test.jsx` | 4 | Carga, error y lista vacía |
| `pages/NoEncontrado.test.jsx` | 4 | Página 404 |
| Otros 10 archivos | 26 | Botón, carga, filtro, tarjeta, selector de simulación, título, volver arriba, `useVolver`, tema y humo |

## Cobertura

`npm run test:coverage` (reporte HTML en `coverage/`):

| Statements | Branches | Functions | Lines |
| --- | --- | --- | --- |
| 98,83 % | 96,83 % | 98,8 % | 99,51 % |

El umbral está en `jest.config.cjs` (90 % en statements, functions y lines; 80 % en branches) y hace fallar el comando si baja. Se excluyen solo el arranque del navegador (`main.jsx`, `mocks/browser.js`), `config/entorno.js` (Jest lo reemplaza) y los archivos de prueba.

## Pruebas end-to-end (Cypress)

Recorren el sitio compilado (`npm run build`) servido con `vite preview` en `127.0.0.1:4173`, con la misma base que GitHub Pages y la API simulada funcionando en el Service Worker.

| Archivo | Pruebas | Flujo |
| --- | --- | --- |
| `humo.cy.js` | 3 | El sitio carga dentro de su base y la API simulada responde en el navegador |
| `navegacion.cy.js` | 4 | Id inexistente o inválido, página 404, del inicio al detalle y Volver, entrar directo a un detalle y recargar |
| `filtro.cy.js` | 2 | Filtro en la URL que sobrevive a la recarga; cambiar el filtro no agrega entradas al historial |
| `errores.cy.js` | 2 | Error del servidor con Reintentar; sin conexión en un detalle |
| `tema.cy.js` | 1 | Modo oscuro que se mantiene al recargar y al navegar, y vuelta al claro |
| `plan.cy.js` | 2 | Agregar al plan, registrar una sesión, meta semanal, recargar y quitar; peso que cambia las calorías del detalle y se mantiene al recargar |

Reglas que siguen:

- Consultas por rol y texto (`findByRole`, `findByText`), sin `data-testid` ni selectores CSS.
- Datos de los manejadores reales: sin `cy.intercept` ni fixtures.
- Fallas activadas desde el selector "Simulación de la API", como el usuario.
- Sin `cy.wait(milisegundos)`: se espera el resultado visible.
- Cada prueba es independiente; Cypress parte cada una con el almacenamiento vacío. El tema se fija antes de cargar la página para no depender de la preferencia del sistema.
- Sin manejador de `uncaught:exception`: una excepción sin capturar de la aplicación hace fallar la prueba.

### Límites de la capa E2E

El tiempo límite de 15 s, el vencimiento de la caché a los 5 minutos, los datos inválidos, el almacenamiento bloqueado y los cálculos de calorías y de la meta se prueban en Jest con temporizadores falsos y casos controlados: en un navegador real serían lentos o difíciles de provocar.

### Cómo ejecutarlas

```bash
npm run test:e2e      # sin interfaz, igual que en CI
npm run cypress:open  # panel interactivo
```

Se comprobó también el caso negativo: con una prueba modificada para fallar, `npm run test:e2e` terminó con código 1 (13 aprobadas y 1 fallida).

## Integración continua

[`ci.yml`](../.github/workflows/ci.yml) ejecuta en paralelo, en cada push salvo `gh-pages` y en cada pull request hacia `main`:

| Trabajo | Comando | Artefacto |
| --- | --- | --- |
| Lint (ESLint) | `npm run lint` | — |
| Pruebas unitarias (Jest) | `npm run test:coverage` | Reporte de cobertura (7 días) |
| Pruebas E2E (Cypress) | `npm run test:e2e` | Capturas de Cypress, solo si fallan (7 días) |

## Matriz de pruebas en navegadores

Pruebas manuales sobre el sitio publicado (https://l0ncho.github.io/fitness-alonso-basualdo-pfy2202/) en Chrome de escritorio, Chrome a 360 px y Safari en iPhone.

Realizada el **08-12-2026** con Chrome 158.0.8127.108 en Windows 11 (escritorio y vista de 360 px) y Safari en iPhone con iOS 27.2.1. Los 15 casos se aprobaron en los tres navegadores.

| # | Caso | Chrome escritorio | Chrome 360 px | Safari iPhone |
| --- | --- | --- | --- | --- |
| 1 | Inicio carga con la API simulada activa | Aprobado | Aprobado | Aprobado |
| 2 | Listado de 11 entrenamientos con categoría, nivel y duración | Aprobado | Aprobado | Aprobado |
| 3 | Filtro por categoría y recarga con el filtro | Aprobado | Aprobado | Aprobado |
| 4 | Detalle con ejercicios y calorías | Aprobado | Aprobado | Aprobado |
| 5 | Volver regresa al listado | Aprobado | Aprobado | Aprobado |
| 6 | Agregar a mi plan y ver "Está en tu plan" | Aprobado | Aprobado | Aprobado |
| 7 | Registrar sesión: progreso y meta semanal | Aprobado | Aprobado | Aprobado |
| 8 | Recargar Mi plan conserva plan y sesiones | Aprobado | Aprobado | Aprobado |
| 9 | Indicar peso y ver las calorías recalculadas en plan y detalle | Aprobado | Aprobado | Aprobado |
| 10 | Peso inválido muestra el error junto al campo | Aprobado | Aprobado | Aprobado |
| 11 | Quitar del plan con confirmación | Aprobado | Aprobado | Aprobado |
| 12 | Error del servidor y Reintentar | Aprobado | Aprobado | Aprobado |
| 13 | Entrenamiento inexistente e id inválido | Aprobado | Aprobado | Aprobado |
| 14 | Página 404 y recarga en ruta interna | Aprobado | Aprobado | Aprobado |
| 15 | Tema oscuro que se mantiene al recargar | Aprobado | Aprobado | Aprobado |

## Errores encontrados y corregidos

### Errores encontrados durante el desarrollo

| Problema | Cómo se detectó | Corrección |
| --- | --- | --- |
| El botón del tema decía siempre "Modo oscuro" y marcaba el estado solo con el color, lo que confundía al verlo | Revisión de la interfaz | El botón dice el modo al que cambia ("Modo oscuro" o "Modo claro") y deja de usar `aria-pressed`, que no corresponde cuando el nombre cambia |
| La parte vacía de la barra de la meta semanal se veía gris oscuro (estilo del navegador) | Revisión de la interfaz | Colores propios del tema para el fondo y el avance, en Chrome, Safari y Firefox |
| El formulario del peso ocupaba mucho espacio estando siempre abierto | Revisión de la interfaz | El peso es una tarjeta del progreso y el formulario se despliega solo al usarlo, con el foco gestionado |
| Al pulsar "Agregar a mi plan", "Quitar del plan", "Cancelar" o "Sí, quitar", el botón desaparecía y el foco del teclado se perdía | Revisión del código | El foco pasa al control que reemplaza al botón ("Ir a mi plan", "Sí, quitar", "Quitar del plan") o, al quitar un entrenamiento, al título de la página. Las pruebas lo verifican |
| El error del peso no se anunciaba en los lectores de pantalla | Revisión del código | El mensaje lleva `role="alert"` además de estar asociado al campo |
| Una prueba esperaba encontrar "Categoría: Cardio" como un solo texto, pero el prefijo para lectores de pantalla va en un elemento aparte | Jest | La prueba busca el texto en el contenido de la página (`toHaveTextContent`) en lugar de un solo nodo |
