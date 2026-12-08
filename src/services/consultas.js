import { gql } from '@apollo/client'
import { PESO_REFERENCIA_KG } from '../utils/entrenamientos.js'
import { convertirEntero } from '../utils/ids.js'

// Detalle de un entrenamiento con sus ejercicios y las calorías estimadas para el peso indicado,
// en una sola petición. Se piden solo los campos que usa su página (met lo guarda Mi plan)
export const DETALLE_ENTRENAMIENTO = gql`
  query DetalleEntrenamiento($id: ID!, $pesoKg: Float!) {
    entrenamiento(id: $id) {
      id
      titulo
      categoria
      nivel
      duracionMinutos
      descripcion
      met
      calorias(pesoKg: $pesoKg)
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

// Variables de DETALLE_ENTRENAMIENTO a partir del id de la URL y el peso, o null si el id no es
// válido (entonces no se consulta). El id va normalizado: "7" y "007" comparten la entrada de caché
export function variablesDetalleEntrenamiento(entrenamientoId, pesoKg = PESO_REFERENCIA_KG) {
  const id = convertirEntero(entrenamientoId)
  return id === null ? null : { id: String(id), pesoKg }
}
