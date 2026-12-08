import { ETIQUETAS_CATEGORIA, ETIQUETAS_NIVEL } from '../utils/entrenamientos.js'

const clasesEtiqueta = 'rounded-full border border-borde bg-fondo px-3 py-0.5 text-sm text-texto'

// Categoría y, si se indica, nivel de un entrenamiento. La usan el listado, el detalle y Mi plan
function EtiquetasEntrenamiento({ categoria, nivel }) {
  return (
    <p className="flex flex-wrap gap-2">
      <span className={clasesEtiqueta}>
        <span className="sr-only">Categoría: </span>
        {ETIQUETAS_CATEGORIA[categoria]}
      </span>
      {nivel && (
        <span className={clasesEtiqueta}>
          <span className="sr-only">Nivel: </span>
          {ETIQUETAS_NIVEL[nivel]}
        </span>
      )}
    </p>
  )
}

export default EtiquetasEntrenamiento
