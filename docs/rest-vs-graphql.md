# REST frente a GraphQL

## Comparación general

| Aspecto | REST | GraphQL |
| --- | --- | --- |
| Endpoints | Uno por recurso (`/api/entrenamientos`) | Uno solo (`/graphql`) |
| Forma de la respuesta | La define el servidor | La define la consulta: solo los campos pedidos |
| Datos relacionados | Varias peticiones o un endpoint a medida | Una consulta con los datos anidados |
| Parámetros | En la URL o el cuerpo | Variables y argumentos en cualquier campo |
| Errores | Código HTTP | Arreglo `errors` con `path` y `extensions.code`, a menudo con HTTP 200 |
| Caché | Por URL | Normalizada por tipo e id (Apollo) |

## Aplicado a Focus

### Entrenamientos por REST

El listado es una colección simple y siempre igual: todos los entrenamientos con los mismos seis campos. Un `GET /api/entrenamientos` con caché por URL es lo más directo, y el filtro por categoría se resuelve en el navegador sin nuevas peticiones.

### Detalle por GraphQL

El detalle necesita el entrenamiento, sus ejercicios y las calorías para el peso del usuario. Con GraphQL:

- **Una sola petición** trae el entrenamiento con sus ejercicios anidados. En REST serían dos endpoints (entrenamiento y ejercicios) o uno a medida.
- **Solo los campos que usa la página:** `codigoCompendium` existe en los datos pero no se pide; `met` se pide porque Mi plan lo guarda.
- **Argumentos en un campo:** `calorias(pesoKg: 90)` calcula las calorías para el peso indicado sin cambiar el resto de la consulta. En REST sería un parámetro de la URL (`?pesoKg=90`) que cambia la clave de caché de todo el recurso; en Apollo, cada peso es una entrada distinta solo del campo `calorias`.

## Diferencias reales encontradas

### Errores

- **REST:** un entrenamiento inexistente sería un `404`; el error del servidor es un `500` con `{ mensaje }`.
- **GraphQL:** un entrenamiento inexistente responde `200` con `entrenamiento: null` y un error `NOT_FOUND` en `errors`. Apollo 4 entrega un `500` cuyo cuerpo trae `errors` como `CombinedGraphQLErrors` y no como `ServerError`, así que el tipo se decide por `extensions.code`. `utils/errores.js` deja ambos casos en el mismo tipo propio.

### Caché

- **REST:** la caché propia del cliente HTTP guarda cada URL con la hora de llegada.
- **GraphQL:** `InMemoryCache` no guarda cuándo llegó un dato. Un enlace de Apollo anota la hora de cada respuesta válida para calcular el mismo vencimiento de 5 minutos.

### Reintento

- **REST:** reintentar repite la petición ignorando la caché.
- **GraphQL:** `refetch` mantiene los datos que había mientras pide de nuevo, igual que REST.
