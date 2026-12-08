# Diagramas

Diagramas en Mermaid; GitHub los muestra como imagen.

## Arquitectura

```mermaid
flowchart TB
  subgraph Navegador
    subgraph Interfaz["Interfaz (React)"]
      Paginas["Páginas: Inicio, Entrenamientos,<br/>Entrenamiento, Mi plan, NoEncontrado"]
      Componentes["Componentes compartidos<br/>(EstadoConsulta, Aviso, Boton…)"]
    end
    subgraph Estado["Hooks"]
      UC["useConsulta / useEntrenamientos"]
      UD["useDetalleEntrenamiento"]
      UP["usePlan / usePeso"]
    end
    subgraph Servicios
      HTTP["clienteHttp<br/>caché 5 min · tiempo límite 15 s"]
      Apollo["clienteApollo<br/>caché normalizada · validación"]
    end
    Utils["utils: validación, errores,<br/>calorías, plan, perfil"]
    LS[("localStorage<br/>plan · peso · tema")]
    SW["Service Worker (MSW)"]
    Datos[("mocks/datos.js")]
  end

  Paginas --> Componentes
  Paginas --> UC & UD & UP
  UC --> HTTP
  UD --> Apollo
  UP --> Utils
  UP --> LS
  HTTP -- "GET /api/entrenamientos" --> SW
  Apollo -- "POST /graphql" --> SW
  SW --> Datos
  HTTP & Apollo --> Utils
```

## Flujo del usuario

```mermaid
flowchart LR
  Inicio -- "Explorar entrenamientos" --> Listado["Entrenamientos<br/>(REST, filtro en la URL)"]
  Listado -- "Ver ejercicios" --> Detalle["Entrenamiento<br/>(GraphQL)"]
  Detalle -- "Agregar a mi plan" --> Plan["Mi plan<br/>(localStorage)"]
  Plan -- "Registrar sesión de hoy" --> Plan
  Plan -- "Indicar mi peso" --> Plan
  Plan -- "enlace del entrenamiento" --> Detalle
  Detalle -- "Volver" --> Listado
```

## Flujo de una consulta con caché y errores

```mermaid
flowchart TD
  A["La página pide los datos"] --> B{"¿Hay dato en caché?"}
  B -- "Sí, vigente" --> C["Se muestra sin petición"]
  B -- "Sí, vencido" --> D["Se muestra y se actualiza<br/>en segundo plano"]
  B -- "No" --> E["Petición con tiempo límite de 15 s"]
  D --> E
  E --> F{"Resultado"}
  F -- "Respuesta válida" --> G["Se guarda en caché y se muestra"]
  F -- "Estructura inválida" --> H["Datos incompletos + Reintentar"]
  F -- "500 / sin conexión" --> I["Error del servidor o Sin conexión + Reintentar"]
  F -- "15 s sin respuesta" --> J["Tiempo agotado + Reintentar"]
  F -- "NOT_FOUND / id inválido" --> K["No encontrado, sin Reintentar"]
  F -- "Se salió de la página" --> L["Cancelada: no se muestra error"]
```

## Mi plan y la meta semanal

```mermaid
flowchart TD
  S["Sesión registrada<br/>(fecha local)"] --> W{"¿Es de esta semana<br/>(lunes a domingo)?"}
  W -- "No" --> X["Cuenta para los totales,<br/>no para la meta"]
  W -- "Sí" --> M{"Intensidad según el MET"}
  M -- "Ligera (< 3)" --> L0["0 minutos"]
  M -- "Moderada (3 a < 6)" --> L1["Minutos × 1"]
  M -- "Vigorosa (≥ 6)" --> L2["Minutos × 2"]
  L1 & L2 --> T["Suma de la semana frente a 150 min (OMS)"]
  P["Peso del usuario<br/>(o 70 kg)"] --> K["Calorías = MET × 3,5 × peso ÷ 200 × minutos"]
```

## Arquitectura de pruebas

```mermaid
flowchart TB
  subgraph Jest["Jest + React Testing Library (jsdom)"]
    Unit["Lógica pura y componentes"]
    Pag["Páginas con renderizar()"]
    Node["msw/node con los manejadores reales"]
    Unit --> Node
    Pag --> Node
  end
  subgraph E2E["Cypress (navegador real)"]
    Build["npm run build"] --> Preview["vite preview<br/>127.0.0.1:4173"]
    Preview --> SWE["Service Worker (MSW)"]
    Specs["cypress/e2e/*.cy.js<br/>@testing-library/cypress"] --> Preview
  end
  Handlers[("src/mocks/handlers.js")]
  Node --> Handlers
  SWE --> Handlers
```

## Integración continua

```mermaid
flowchart LR
  Push["Push o pull request<br/>(salvo gh-pages)"] --> Lint["Lint<br/>npm run lint"]
  Push --> Jest["Pruebas unitarias<br/>npm run test:coverage"]
  Push --> Cy["Pruebas E2E<br/>npm run test:e2e"]
  Jest --> Cob[["Artefacto: cobertura"]]
  Cy -. "solo si falla" .-> Cap[["Artefacto: capturas"]]
```
