import { Link } from 'react-router'
import EtiquetasEntrenamiento from '../EtiquetasEntrenamiento.jsx'
import { clasesBoton } from '../../styles/clases.js'
import { formatearDuracion } from '../../utils/formato.js'

// Tarjeta de un entrenamiento del listado: título, categoría y nivel, duración, descripción y el
// enlace a sus ejercicios
function TarjetaEntrenamiento({ entrenamiento }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-borde bg-superficie p-5">
      <header>
        <h2 className="mb-2">{entrenamiento.titulo}</h2>
        <EtiquetasEntrenamiento categoria={entrenamiento.categoria} nivel={entrenamiento.nivel} />
      </header>
      <p className="text-sm font-semibold text-texto-suave">
        Duración: {formatearDuracion(entrenamiento.duracionMinutos)}
      </p>
      <p className="text-texto">{entrenamiento.descripcion}</p>
      <Link
        to={`/entrenamientos/${entrenamiento.id}`}
        className={`${clasesBoton('secundario', 'compacto')} mt-auto self-start`}
      >
        Ver ejercicios<span className="sr-only"> de {entrenamiento.titulo}</span>
      </Link>
    </article>
  )
}

export default TarjetaEntrenamiento
