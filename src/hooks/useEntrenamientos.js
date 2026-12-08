import { RECURSO_ENTRENAMIENTOS } from '../services/entrenamientos.js'
import { useConsulta } from './useConsulta.js'

// Listado de entrenamientos: { datos, cargando, error, reintentar }
export function useEntrenamientos() {
  return useConsulta(RECURSO_ENTRENAMIENTOS)
}
