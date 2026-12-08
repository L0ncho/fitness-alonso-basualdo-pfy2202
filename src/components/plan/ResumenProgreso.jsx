import { useId } from 'react'
import { formatearCalorias, formatearDuracion } from '../../utils/formato.js'

const clasesDato = 'rounded-xl border border-borde bg-superficie p-4'

// Totales del plan: entrenamientos, sesiones realizadas, tiempo y calorías acumuladas
function ResumenProgreso({ resumen }) {
  const idTitulo = useId()

  return (
    <section aria-labelledby={idTitulo} className="mb-6">
      <h2 id={idTitulo}>Tu progreso</h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className={clasesDato}>
          <dt className="text-sm text-texto-suave">Entrenamientos en el plan</dt>
          <dd className="text-2xl font-bold text-texto">{resumen.entrenamientos}</dd>
        </div>
        <div className={clasesDato}>
          <dt className="text-sm text-texto-suave">Sesiones realizadas</dt>
          <dd className="text-2xl font-bold text-texto">{resumen.sesiones}</dd>
        </div>
        <div className={clasesDato}>
          <dt className="text-sm text-texto-suave">Tiempo entrenado</dt>
          <dd className="text-2xl font-bold text-texto">{formatearDuracion(resumen.minutos)}</dd>
        </div>
        <div className={clasesDato}>
          <dt className="text-sm text-texto-suave">Calorías estimadas</dt>
          <dd className="text-2xl font-bold text-acento">{formatearCalorias(resumen.calorias)}</dd>
        </div>
      </dl>
    </section>
  )
}

export default ResumenProgreso
