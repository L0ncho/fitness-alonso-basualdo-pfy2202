import { formatearSegundos, formatearSeries } from '../../utils/formato.js'

// Un ejercicio de la rutina: nombre, series por repeticiones o por tiempo, descanso e indicación
function Ejercicio({ ejercicio }) {
  return (
    <article className="rounded-xl border border-borde bg-superficie p-4">
      <h3 className="mb-1 text-lg font-semibold text-texto">{ejercicio.nombre}</h3>
      <p className="font-semibold text-primario">
        {formatearSeries(ejercicio.series, ejercicio.repeticiones, ejercicio.duracionSegundos)}
      </p>
      <p className="text-sm text-texto-suave">
        {ejercicio.descansoSegundos === 0
          ? 'Sin descanso'
          : `Descanso: ${formatearSegundos(ejercicio.descansoSegundos)}`}
      </p>
      <p className="mt-2 text-texto">{ejercicio.indicacion}</p>
    </article>
  )
}

export default Ejercicio
