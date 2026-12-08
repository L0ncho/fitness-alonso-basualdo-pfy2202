# API simulada

Las dos APIs las responde MSW (Mock Service Worker): en el navegador, un Service Worker intercepta las peticiones; en las pruebas de Jest, `msw/node` usa los mismos manejadores ([`handlers.js`](../src/mocks/handlers.js)). Los datos están en [`datos.js`](../src/mocks/datos.js), sin lógica. Las rutas son relativas a la base del sitio, así funcionan igual en desarrollo y en GitHub Pages.

Cada respuesta llega con una demora de 400 a 900 ms, como una red real.

## API REST

### `GET /api/entrenamientos`

Listado de los 11 entrenamientos, con solo los campos que muestra la página:

```json
[
  {
    "id": 3,
    "titulo": "Salto de cuerda",
    "categoria": "cardio",
    "nivel": "intermedio",
    "duracionMinutos": 15,
    "descripcion": "Series cortas de salto de cuerda que suben rápido las pulsaciones y trabajan la coordinación."
  }
]
```

| Campo | Tipo | Valores |
| --- | --- | --- |
| `id` | entero positivo | Estable; los ejercicios se asocian a él |
| `titulo` | texto | |
| `categoria` | texto | `cardio`, `fuerza`, `hiit` o `flexibilidad` |
| `nivel` | texto | `principiante`, `intermedio` o `avanzado` |
| `duracionMinutos` | entero positivo | |
| `descripcion` | texto | |

Errores: `500` con `{ "mensaje": "…" }` en el modo "Error del servidor" y un error de red en "Sin conexión".

## API GraphQL

Endpoint único `POST /graphql`. La consulta se ejecuta de verdad contra el esquema con `graphql-js`: se responden solo los campos pedidos y los errores llevan `path` y `extensions.code`. El ejecutor se descarga recién con la primera consulta GraphQL.

### Esquema

```graphql
type Query {
  entrenamiento(id: ID!): Entrenamiento
}

type Entrenamiento {
  id: Int!
  titulo: String!
  categoria: String!
  nivel: String!
  duracionMinutos: Int!
  descripcion: String!
  met: Float!
  calorias(pesoKg: Float = 70): Int!
  ejercicios: [Ejercicio!]!
}

type Ejercicio {
  id: Int!
  nombre: String!
  series: Int!
  repeticiones: Int        # null si el ejercicio se mide por tiempo
  duracionSegundos: Int    # null si el ejercicio se mide por repeticiones
  descansoSegundos: Int!
  indicacion: String!
}
```

El argumento `id` es `ID` (texto) para validarlo: `"7"` y `"007"` son el mismo entrenamiento.

### Consulta `DetalleEntrenamiento`

```graphql
query DetalleEntrenamiento($id: ID!, $pesoKg: Float!) {
  entrenamiento(id: $id) {
    id titulo categoria nivel duracionMinutos descripcion met
    calorias(pesoKg: $pesoKg)
    ejercicios { id nombre series repeticiones duracionSegundos descansoSegundos indicacion }
  }
}
```

Variables: `{ "id": "3", "pesoKg": 70 }`. Respuesta (resumida):

```json
{
  "data": {
    "entrenamiento": {
      "id": 3,
      "titulo": "Salto de cuerda",
      "met": 11.8,
      "calorias": 217,
      "ejercicios": [
        { "id": 301, "nombre": "Salto con ambos pies", "series": 5, "repeticiones": null, "duracionSegundos": 60, "descansoSegundos": 30, "indicacion": "Entre 100 y 120 saltos por minuto, sobre la punta de los pies." }
      ]
    }
  }
}
```

### Calorías

Se estiman con la fórmula de gasto energético por MET:

> kcal = MET × 3,5 × peso (kg) ÷ 200 × minutos

redondeado a kcal enteras ([`entrenamientos.js`](../src/utils/entrenamientos.js)). El peso llega en el argumento `pesoKg` (de 30 a 300 kg, con un decimal); sin argumento se usan 70 kg. El MET de cada entrenamiento sale del *Adult Compendium of Physical Activities* (2024, [pacompendium.com](https://pacompendium.com/)):

| Entrenamiento | Código | Actividad del Compendium | MET | kcal (70 kg) |
| --- | --- | --- | --- | --- |
| Caminata rápida (30 min) | 17220 | Caminata de 6,4 a 7,1 km/h, terreno plano, paso muy enérgico | 5,5 | 202 |
| Trote continuo (30 min) | 12030 | Carrera de 8 a 8,4 km/h | 8,5 | 312 |
| Salto de cuerda (15 min) | 15551 | Salto de cuerda, ritmo moderado, 100 a 120 saltos por minuto | 11,8 | 217 |
| Fuerza de tren superior (40 min) | 02054 | Entrenamiento de fuerza, varios ejercicios, 8 a 15 repeticiones | 3,5 | 172 |
| Fuerza de tren inferior (40 min) | 02052 | Entrenamiento de fuerza, sentadillas y peso muerto | 5,0 | 245 |
| Core (20 min) | 02024 | Calistenia ligera (abdominales, plancha) | 2,8 | 69 |
| Peso corporal en casa (30 min) | 02020 | Calistenia vigorosa (flexiones, burpees) | 7,5 | 276 |
| Tabata (20 min) | 02214 | Ejercicio interválico de alta intensidad, Tabata, esfuerzo vigoroso | 11,0 | 270 |
| Circuito HIIT (25 min) | 02040 | Entrenamiento en circuito con pesas rusas, intensidad vigorosa | 7,5 | 230 |
| Yoga básico (30 min) | 02150 | Yoga, hatha | 2,3 | 85 |
| Movilidad y estiramientos (15 min) | 02101 | Estiramiento suave | 2,3 | 42 |

### Errores

| Caso | Respuesta | En la interfaz |
| --- | --- | --- |
| Entrenamiento inexistente | `200`, `entrenamiento: null` y error `NOT_FOUND` | "Entrenamiento no encontrado", sin Reintentar |
| Id inválido (`abc`, `0`, `-1`, `1.5`) | `200` y error `BAD_USER_INPUT` | La página no consulta: informa lo mismo que un inexistente |
| Peso inválido en `pesoKg` | Error `BAD_USER_INPUT` en `calorias` | No ocurre: la interfaz valida el peso antes |
| Modo "Error del servidor" | `500` con `errors` e `INTERNAL_SERVER_ERROR` | "Error del servidor" con Reintentar |
| Modo "Sin conexión" | Error de red | "Sin conexión" con Reintentar |

El entrenamiento inexistente y el id inválido tienen prioridad sobre las fallas simuladas: reintentar no los arregla.

## Modos de simulación

El selector "Simulación de la API" del pie guarda el modo en `sessionStorage` ([`simulacion.js`](../src/mocks/simulacion.js)) y aplica desde la siguiente petición:

| Modo | Efecto |
| --- | --- |
| Normal | Respuesta en 400 a 900 ms |
| Error del servidor (500) | REST: `500` con `mensaje`; GraphQL: `500` con `errors` |
| Sin conexión | Error de red |
| Respuesta lenta (4 s) | Responde a los 4 s, sin agotar el tiempo límite de 15 s |
| Sin respuesta | No responde nunca: el cliente corta a los 15 s con "Tiempo agotado" |

## Datos

- 11 entrenamientos en las cuatro categorías y los tres niveles, con 3 a 5 ejercicios cada uno (42 en total).
- Cada ejercicio se mide por repeticiones o por tiempo, nunca por ambos. La caminata y el trote son bloques continuos cuya duración suma la del entrenamiento.
- Cada entrenamiento guarda su `met` y su `codigoCompendium`; el código no forma parte del esquema.

## MSW en producción y en las pruebas

- **En el sitio publicado**, MSW responde desde el Service Worker (`public/mockServiceWorker.js`, generado por MSW). La aplicación se monta recién cuando el worker está activo, para que ninguna petición se adelante.
- **En Jest**, un servidor `msw/node` único ([`servidor.js`](../src/test/servidor.js)) responde con los mismos manejadores. Los casos especiales se agregan con `server.use(...)` en la prueba.
- **En Cypress**, el build servido con `vite preview` registra el mismo Service Worker que GitHub Pages; las pruebas no usan `cy.intercept`.
