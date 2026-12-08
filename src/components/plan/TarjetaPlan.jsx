import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Boton from '../Boton.jsx'
import EtiquetasEntrenamiento from '../EtiquetasEntrenamiento.jsx'
import RegistroSesion from './RegistroSesion.jsx'
import { formatearCalorias, formatearDuracion } from '../../utils/formato.js'
import { caloriasPorSesion, intensidad } from '../../utils/plan.js'

// Un entrenamiento de Mi plan: datos por sesión (calorías para el peso indicado e intensidad,
// que define cuánto suma a la meta semanal), sesiones registradas y acciones.
// Quitar pide confirmar en la misma tarjeta, porque se pierden las sesiones registradas. Como el
// botón pulsado desaparece, el foco pasa a "Sí, quitar" al pedir confirmación y vuelve a
// "Quitar del plan" al cancelar (solo tras una acción del usuario, no al montar la tarjeta)
function TarjetaPlan({ entrada, pesoKg, onRegistrar, onQuitar }) {
  const [confirmando, setConfirmando] = useState(false)
  const refQuitar = useRef(null)
  const refSiQuitar = useRef(null)
  const moverFoco = useRef(false)

  useEffect(() => {
    if (!moverFoco.current) return
    ;(confirmando ? refSiQuitar : refQuitar).current?.focus()
  }, [confirmando])

  function cambiarConfirmacion(valor) {
    moverFoco.current = true
    setConfirmando(valor)
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-borde bg-superficie p-5">
      <header>
        <h2 className="mb-2">
          <Link to={`/entrenamientos/${entrada.id}`}>{entrada.titulo}</Link>
        </h2>
        <EtiquetasEntrenamiento categoria={entrada.categoria} />
      </header>
      <p className="text-sm text-texto-suave">
        Por sesión: {formatearDuracion(entrada.duracionMinutos)} ·{' '}
        {formatearCalorias(caloriasPorSesion(entrada, pesoKg))} · intensidad {intensidad(entrada.met)}
      </p>
      <RegistroSesion titulo={entrada.titulo} sesiones={entrada.sesiones} onRegistrar={onRegistrar} />

      {confirmando ? (
        <div role="group" aria-label={`Confirmar quitar ${entrada.titulo}`} className="flex flex-wrap items-center gap-3">
          <p className="text-texto">¿Quitar {entrada.titulo} de tu plan? Se perderán sus sesiones registradas.</p>
          <Boton ref={refSiQuitar} variante="secundario" tamano="compacto" onClick={onQuitar}>
            Sí, quitar
          </Boton>
          <Boton variante="secundario" tamano="compacto" onClick={() => cambiarConfirmacion(false)}>
            Cancelar
          </Boton>
        </div>
      ) : (
        <Boton
          ref={refQuitar}
          variante="secundario"
          tamano="compacto"
          onClick={() => cambiarConfirmacion(true)}
          className="self-start"
        >
          Quitar del plan<span className="sr-only"> {entrada.titulo}</span>
        </Boton>
      )}
    </article>
  )
}

export default TarjetaPlan
