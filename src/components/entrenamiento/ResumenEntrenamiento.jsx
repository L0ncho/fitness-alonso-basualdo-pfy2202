import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router'
import Boton from '../Boton.jsx'
import { PESO_REFERENCIA_KG } from '../../utils/entrenamientos.js'
import { formatearCalorias, formatearDuracion, formatearPeso } from '../../utils/formato.js'

// Resumen del entrenamiento junto a los ejercicios: duración, calorías estimadas y el botón para
// agregarlo a Mi plan. Si ya está en el plan, el botón se reemplaza por el enlace al plan.
// peso: el que indicó el usuario, o null (entonces las calorías son para el peso de referencia)
function ResumenEntrenamiento({ entrenamiento, peso, enPlan, onAgregar }) {
  const idTitulo = useId()
  const refEnlacePlan = useRef(null)
  const moverFoco = useRef(false)

  // Al agregar, el botón desaparece: el foco pasa al enlace "Ir a mi plan" que lo reemplaza
  useEffect(() => {
    if (moverFoco.current && enPlan) refEnlacePlan.current?.focus()
  }, [enPlan])

  function agregar() {
    moverFoco.current = true
    onAgregar()
  }

  return (
    <aside
      aria-labelledby={idTitulo}
      className="rounded-xl border border-borde bg-superficie p-5 md:sticky md:top-4"
    >
      <h2 id={idTitulo}>Resumen</h2>
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt className="text-texto-suave">Duración</dt>
        <dd className="font-semibold text-texto">{formatearDuracion(entrenamiento.duracionMinutos)}</dd>
        <dt className="text-texto-suave">Ejercicios</dt>
        <dd className="font-semibold text-texto">{entrenamiento.ejercicios.length}</dd>
        <dt className="text-texto-suave">Calorías</dt>
        <dd className="font-semibold text-acento">{formatearCalorias(entrenamiento.calorias)}</dd>
      </dl>
      <p className="mb-4 text-sm text-texto-suave">
        {peso === null ? (
          <>
            Calorías estimadas para una persona de {formatearPeso(PESO_REFERENCIA_KG)}, según la
            intensidad de la actividad. Puedes indicar tu peso en <Link to="/mi-plan">Mi plan</Link>.
          </>
        ) : (
          <>Calorías estimadas para tu peso ({formatearPeso(peso)}), según la intensidad de la actividad.</>
        )}
      </p>
      {/* La región anuncia el cambio al agregar el entrenamiento al plan */}
      <div aria-live="polite">
        {enPlan ? (
          <p className="text-texto">
            <span className="font-semibold text-exito">Está en tu plan.</span>{' '}
            <Link ref={refEnlacePlan} to="/mi-plan">
              Ir a mi plan
            </Link>
          </p>
        ) : (
          <Boton onClick={agregar} className="w-full">
            Agregar a mi plan
          </Boton>
        )}
      </div>
    </aside>
  )
}

export default ResumenEntrenamiento
