# Decisiones técnicas

## Reutilización dentro del proyecto

- **Una sola forma de estado para las dos APIs:** `useConsulta` (REST) y `useDetalleEntrenamiento` (GraphQL) entregan `{ datos, cargando, error, reintentar }`, y `EstadoConsulta` muestra la carga, el error y la lista vacía igual en todas las páginas.
- **Errores normalizados:** `utils/errores.js` convierte los errores de `fetch`, de HTTP y de Apollo en un tipo propio (`servidor`, `red`, `tiempo-agotado`, `no-encontrado`, `datos-incompletos`, `cancelado`) con su mensaje. Las vistas no conocen el origen del error.
- **Validación en un solo lugar:** `utils/validacion.js` revisa las respuestas REST y GraphQL y el plan guardado. Un dato inválido produce "datos incompletos" y nunca una página rota.
- **Cálculo de calorías compartido:** `calcularCalorias` lo usan la API simulada (para el campo `calorias`) y Mi plan (que calcula sin consultar la API). Así ambos dan siempre la misma cifra.
- **Componentes compartidos:** `EtiquetasEntrenamiento` (categoría y nivel) en el listado, el detalle y Mi plan; `AvisoPlan` para los problemas de guardado; `Boton` y las clases de `styles/clases.js` para que botones y enlaces con aspecto de botón se vean iguales.

## Capa de datos

- **Tiempo límite de 15 s** en toda petición, incluida la lectura del cuerpo. Al vencer, el error propio "Tiempo agotado" ofrece Reintentar. La respuesta lenta del selector (4 s) no lo activa. Una cancelación nunca se muestra como error.
- **Caché de 5 minutos** en REST (por URL) y en Apollo (normalizada por tipo e id). Un dato vencido se muestra al instante mientras se actualiza en segundo plano.
- **Validación antes de la caché:** en Apollo, un enlace valida el resultado antes de que se escriba en `InMemoryCache`, así un dato inválido nunca entra a la caché.
- **El peso como argumento de GraphQL:** `calorias(pesoKg:)` es un campo con argumento. La API calcula las calorías del peso que se le pide, y Apollo guarda cada peso en su propia entrada de la caché. Se eligió así en lugar de calcular en el cliente porque el detalle muestra lo que entrega la API, que es la fuente de los datos del entrenamiento.
- **`import.meta.env` solo en `config/entorno.js`:** Jest lo reemplaza por un módulo de pruebas y el resto del código no depende de Vite.

## Mi plan, peso y meta semanal

- **Sin cuentas:** un registro e inicio de sesión real necesita un servidor que guarde las cuentas y verifique contraseñas de forma segura. Simularlo en el navegador dejaría las contraseñas legibles en `localStorage`: parecería seguridad sin serlo. El plan y el peso se guardan solo en este navegador y la interfaz lo dice.
- **El plan guarda el MET, no las calorías:** las calorías dependen del peso, que puede cambiar. Guardar el MET permite recalcularlas siempre con el peso vigente y calcular la intensidad de cada sesión.
- **Plan dañado:** si lo guardado no es JSON o no tiene la forma esperada (por ejemplo, un plan guardado con una versión anterior), se parte de un plan vacío y se avisa, en lugar de romper la página.
- **Meta semanal según la OMS:** la recomendación para adultos es de al menos 150 minutos semanales de actividad moderada; un minuto vigoroso equivale a dos moderados. La intensidad sale del MET con los cortes habituales: menos de 3 es ligera (no suma), de 3 a menos de 6 es moderada y desde 6 es vigorosa. La semana va de lunes a domingo en la hora local: una sesión registrada de noche queda en su día y no en el siguiente.
- **Peso opcional y acotado:** de 30 a 300 kg con un decimal, porque fuera de ese rango casi siempre es un error de tipeo. Sin peso se usan 70 kg, el valor de referencia que se indica junto a las calorías.
- **Sin recomendaciones según el peso:** el peso por sí solo no indica qué rutina le conviene a una persona; recomendar ejercicio sin conocer su objetivo, su nivel y su salud no tiene fundamento.

## Carga

- Cada página se descarga recién al visitarla (`lazy`). Apollo viaja junto a la página del detalle, la única que usa GraphQL.
- `graphql` se divide en dos archivos: el analizador, que usan MSW y Apollo al iniciar, y el ejecutor, que solo necesita la API simulada y se descarga con la primera consulta GraphQL.
- MSW se importa de forma dinámica en su propio archivo, que no cambia entre publicaciones y el navegador reutiliza desde su caché.

## Estado

- El filtro vive en la URL con `replace`: se comparte, sobrevive a la recarga y no llena el historial.
- La lista filtrada, el progreso y la meta semanal se calculan en cada render; no se guardan en el estado.
- El formulario del peso es un dato más del progreso y se despliega solo al usarlo, para no ocupar espacio con algo que se usa una vez.

### Tema sin destello

`vite.config.js` inserta en el `<head>` un script que aplica el tema guardado (o la preferencia del sistema) antes del primer pintado. La clave y los valores salen de `utils/tema.js`, la misma fuente que usa la aplicación.

## Accesibilidad

- Consultas y estructura por rol: regiones con título (`aria-labelledby`), listas, `aside` para el resumen y `dl` para los datos del progreso.
- Los cambios se anuncian con regiones vivas: el resultado del filtro, "Está en tu plan", el total de sesiones y el peso.
- Los errores llevan `role="alert"`. El error del peso se asocia al campo con `aria-describedby` y `aria-invalid`.
- El formulario del peso lleva el foco al campo al abrirse y lo devuelve al botón al cerrarse. El botón indica si el formulario está abierto con `aria-expanded`.
- El botón del tema dice el modo al que cambia. Por eso no usa `aria-pressed`: un botón alternable debe mantener su nombre y anunciar su estado; aquí el nombre ya cambia con el estado.
- Quitar un entrenamiento pide confirmar dentro de la misma tarjeta, en lugar de la ventana emergente del navegador.
- Contraste verificado: todos los pares de texto y fondo superan 4,5:1 en ambos temas.

## Pruebas

- **Jest + React Testing Library + MSW:** las pruebas usan los manejadores reales, no simulan `fetch` ni usan `MockedProvider`. Así prueban también la API simulada y la validación.
- **Consultas por rol y texto, sin `data-testid`:** es lo que recomienda Testing Library. Una consulta por rol falla si el elemento deja de ser accesible, así las pruebas comprueban también la accesibilidad. Un `data-testid` solo agrega un atributo que el usuario no ve.
- **Temporizadores falsos** para el tiempo límite, el vencimiento de la caché y las fechas de la meta semanal: nada espera tiempo real.
- **Umbral de cobertura de 90 %** en statements, functions y lines (80 % en branches): `npm run test:coverage` falla si baja.

## Pruebas end-to-end y calidad

- **Cypress contra el build, no contra `npm run dev`:** se prueba lo que se publica (base de la subcarpeta, `404.html`, Service Worker). `vite preview` sirve en `127.0.0.1:4173` con `--strictPort`.
- **Cypress 15.21.2 fijo:** la serie 16 tuvo regresiones con el Service Worker, del que depende la API simulada.
- **`scripts/e2e.js`:** levanta el preview con la API de Vite y ejecuta la CLI de Cypress como proceso hijo; devuelve su código de salida y cierra el servidor. Con una prueba fallida, `npm run test:e2e` termina con código 1.
- **Fallas activadas como el usuario:** desde el selector "Simulación de la API", sin `cy.intercept`.
- **Tiempos de espera por defecto:** las pruebas esperan el resultado visible con los reintentos de Cypress, sin `cy.wait(milisegundos)`. No hizo falta ampliar `defaultCommandTimeout`.

### Linting

ESLint con configuración plana y reglas por entorno: aplicación, pruebas de Jest, pruebas de Cypress (`eslint-plugin-cypress`) y archivos de Node. Además de las recomendadas, el proyecto define reglas propias, cada una justificada en [`eslint.config.js`](../eslint.config.js):

| Regla | Dónde | Razón |
| --- | --- | --- |
| `eqeqeq` | Todo el código | Las respuestas se validan comparando valores: `==` convierte tipos sin avisar (`"3" == 3`) |
| `prefer-const` y `no-var` | Todo el código | `const` deja explícito qué no se reasigna; `var` tiene alcance de función y se eleva |
| `no-console` (permite `warn` y `error`) | Aplicación (`src/`) | Los errores esperados se informan con `console.error`; un `console.log` de depuración no debe llegar al sitio |

`.vscode/settings.json` hace que VS Code corrija con ESLint al guardar. No hay comentarios `eslint-disable`.

### Integración continua

GitHub Actions ejecuta tres trabajos en paralelo en cada push (salvo la rama `gh-pages`) y en cada pull request: Lint, Pruebas unitarias (Jest con cobertura) y Pruebas E2E (Cypress). Usa los mismos comandos que el equipo local, toma Node de `.nvmrc`, no usa secretos (`contents: read`, `persist-credentials: false`) y no publica en GitHub Pages.

## Fuera de alcance y posibles mejoras

- Cuentas de usuario y sincronización entre dispositivos, que necesitan un servidor real.
- Recomendaciones de rutinas, que necesitarían objetivo, nivel, tiempo disponible y estado de salud.
- Editar o borrar una sesión registrada por error.
- Historial de semanas anteriores en la meta semanal.
