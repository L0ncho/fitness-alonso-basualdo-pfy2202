# Funcionalidades

Qué incluye Focus, dónde está en el código y cómo comprobarlo en el sitio publicado.

## Interfaz responsiva

- **Recorrido:** Inicio → Entrenamientos → Entrenamiento → Mi plan, más la página "Página no encontrada". El encabezado tiene la navegación principal (Inicio, Entrenamientos, Mi plan) y el botón del tema; el pie, el selector "Simulación de la API".
- **Estados de cada consulta:** carga, error con Reintentar, lista vacía y datos, siempre con el mismo componente ([`EstadoConsulta.jsx`](../src/components/EstadoConsulta.jsx)). Mientras se actualizan, los datos anteriores siguen visibles y la región se marca con `aria-busy`.
- **Diseño:** de 360 px a escritorio con Tailwind CSS. El listado pasa de una a tres columnas; el detalle muestra el resumen junto a los ejercicios en escritorio y debajo en el celular; el progreso de Mi plan usa cuatro columnas en escritorio y dos en el celular.
- **Tema claro y oscuro:** verde esmeralda sobre blanco en el tema claro y verde lima sobre negro carbón en el oscuro. Todos los pares de texto y fondo superan 4,5:1. El botón dice el modo al que cambia ("Modo oscuro" o "Modo claro") y la elección se guarda en el navegador; sin elección se sigue la preferencia del sistema. El tema se aplica antes del primer pintado, sin destello.
- **Ícono:** una persona saltando la cuerda ([`favicon.svg`](../public/favicon.svg)).

Cómo comprobarlo: abrir el sitio a 360 px en las herramientas de desarrollo y recorrer las cuatro páginas en ambos temas.

## API REST simulada

- `GET /api/entrenamientos` entrega los 11 entrenamientos con título, duración, categoría (cardio, fuerza, HIIT o flexibilidad), nivel y descripción ([`handlers.js`](../src/mocks/handlers.js)).
- Cliente HTTP propio ([`clienteHttp.js`](../src/services/clienteHttp.js)): caché por URL que vence a los 5 minutos, tiempo límite de 15 s, validación de la respuesta antes de usarla y cancelación al salir de la página.
- El listado ([`Entrenamientos.jsx`](../src/pages/Entrenamientos.jsx)) se filtra por categoría sin nuevas peticiones.

Cómo comprobarlo: abrir Entrenamientos con la pestaña *Network* abierta: una sola petición `api/entrenamientos`. Volver a Inicio y entrar de nuevo antes de 5 minutos: no hay otra petición.

## API GraphQL simulada

- Endpoint único `POST /graphql` con un esquema real: se responden solo los campos pedidos y los errores llevan `path` y `extensions.code`.
- La consulta `DetalleEntrenamiento` trae en una sola petición el entrenamiento, sus ejercicios (series por repeticiones o por tiempo, descanso e indicación), su MET y las calorías estimadas ([`consultas.js`](../src/services/consultas.js)).
- El campo `calorias` recibe el argumento `pesoKg`: la API calcula las calorías para el peso del usuario, o para 70 kg si no lo indicó.
- Apollo Client con caché normalizada por tipo e id ([`clienteApollo.js`](../src/services/clienteApollo.js)), con el mismo vencimiento, tiempo límite y validación que REST.

Cómo comprobarlo: abrir Salto de cuerda y revisar la petición `graphql`: lleva las variables `id` y `pesoKg`. Volver y entrar de nuevo: no hay segunda petición.

## Mi plan

- **Agregar:** desde el detalle, "Agregar a mi plan". Si ya está, el botón se reemplaza por "Está en tu plan" con el enlace al plan.
- **Registrar sesiones:** "Registrar sesión de hoy" en cada entrenamiento, con el total de sesiones y la fecha de la última. Se permite más de una sesión el mismo día.
- **Progreso:** meta semanal, sesiones realizadas, tiempo entrenado, calorías estimadas y el peso.
- **Meta semanal:** avance hacia la recomendación de la OMS de 150 minutos semanales de actividad moderada, con barra de progreso. Las sesiones vigorosas (MET ≥ 6) cuentan doble y las ligeras (MET < 3) no suman. La semana va de lunes a domingo según la hora local. Cada entrenamiento del plan muestra su intensidad.
- **Peso opcional:** la tarjeta "Tu peso" abre un formulario compacto (30 a 300 kg, un decimal, acepta coma). Las calorías del plan y del detalle se recalculan con ese peso. "Usar 70 kg" vuelve al peso de referencia.
- **Quitar:** pide confirmar en la misma tarjeta, porque se pierden las sesiones registradas.
- **Sin cuentas:** todo se guarda en el `localStorage` de este navegador ([`plan.js`](../src/utils/plan.js), [`perfil.js`](../src/utils/perfil.js)). Si lo guardado está dañado, la página lo avisa y parte de un plan vacío; si el navegador no deja guardar, el cambio se usa durante la visita y se avisa que se perderá.

Cómo comprobarlo: agregar un entrenamiento, registrar una sesión, indicar un peso y recargar: todo sigue ahí.

## Navegación

- React Router en modo declarativo, con cada página cargada de forma diferida ([`AppRoutes.jsx`](../src/routes/AppRoutes.jsx)).
- El filtro vive en la URL (`?categoria=fuerza`): se puede compartir, sobrevive a la recarga y no agrega entradas al historial.
- El botón Volver usa el historial si se llegó navegando dentro del sitio y, si no, vuelve al listado ([`useVolver.js`](../src/hooks/useVolver.js)).
- Un id inexistente o inválido muestra "Entrenamiento no encontrado" sin Reintentar; el id inválido no hace ninguna petición.

## Organización y estado

- Capas separadas: datos simulados, servicios, hooks, utilidades puras, componentes y páginas. Ambas APIs comparten la forma del estado `{ datos, cargando, error, reintentar }`, el manejo de errores y la validación.
- Estado derivado (la lista filtrada, el progreso y la meta se calculan, no se guardan), estado en la URL (filtro) y en `localStorage` (plan, peso y tema). Las calorías no se guardan en el plan: se calculan con el MET y el peso vigente.

## Publicación en GitHub Pages

- El build usa la base `/fitness-alonso-basualdo-pfy2202/` ([`vite.config.js`](../vite.config.js)) y copia `index.html` como `404.html`, para que recargar una ruta interna cargue la aplicación.
- El worker de MSW se registra con la base del sitio. Si el navegador no permite Service Workers, se muestra un aviso que lo explica en lugar de una aplicación con todas las consultas fallando.

## Pruebas y calidad

- 513 pruebas automatizadas con Jest, React Testing Library y MSW, con 98,83 % de statements cubiertos.
- 14 pruebas end-to-end con Cypress sobre el build, en un navegador real.
- ESLint con reglas por entorno y reglas propias del proyecto; corrección automática al guardar en VS Code.
- Integración continua con lint, Jest y Cypress en cada push.

Detalle en [pruebas](pruebas.md).
