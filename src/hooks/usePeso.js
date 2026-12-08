import { useState } from 'react'
import { PESO_REFERENCIA_KG } from '../utils/entrenamientos.js'
import { borrarPeso, guardarPeso, leerPeso } from '../utils/perfil.js'

// Peso del usuario: { peso, pesoCalculo, sinGuardar, guardar, usarReferencia }.
// - peso: el que indicó el usuario, o null si no indicó ninguno.
// - pesoCalculo: el que se usa para estimar las calorías (el del usuario o el de referencia).
// - sinGuardar: el último cambio no se pudo guardar (almacenamiento bloqueado). El peso se usa
//   igual durante la visita
export function usePeso() {
  const [estado, setEstado] = useState(() => ({ peso: leerPeso(), sinGuardar: false }))

  return {
    peso: estado.peso,
    pesoCalculo: estado.peso ?? PESO_REFERENCIA_KG,
    sinGuardar: estado.sinGuardar,
    guardar: (peso) => setEstado({ peso, sinGuardar: !guardarPeso(peso) }),
    usarReferencia: () => setEstado({ peso: null, sinGuardar: !borrarPeso() }),
  }
}
