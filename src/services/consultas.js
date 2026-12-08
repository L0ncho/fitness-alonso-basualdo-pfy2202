import { gql } from '@apollo/client'
import { convertirEntero } from '../utils/ids.js'

// Detalle de un entrenamiento con sus ejercicios y calorías, en una sola petición. Se piden solo
// los campos que muestra su página
export const DETALLE_ENTRENAMIENTO = gql`
  query DetalleEntrenamiento($id: ID!) {
    entrenamiento(id: $id) {
      id
      titulo
      categoria
      nivel
      duracionMinutos
      descripcion
      calorias
      ejercicios {
        id
        nombre
        series
        repeticiones
        duracionSegundos
        descansoSegundos
        indicacion
      }
    }
  }
`

// Variables de DETALLE_ENTRENAMIENTO a partir del id de la URL, o null si el id no es válido
// (entonces no se consulta). El id va normalizado: "7" y "007" comparten la entrada de caché
export function variablesDetalleEntrenamiento(entrenamientoId) {
  const id = convertirEntero(entrenamientoId)
  return id === null ? null : { id: String(id) }
}
