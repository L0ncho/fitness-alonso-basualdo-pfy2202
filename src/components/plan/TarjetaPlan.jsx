import { useState } from 'react'
import { Link } from 'react-router'
import Boton from '../Boton.jsx'
import EtiquetasEntrenamiento from '../EtiquetasEntrenamiento.jsx'
import RegistroSesion from './RegistroSesion.jsx'
import { formatearCalorias, formatearDuracion } from '../../utils/formato.js'
import { caloriasPorSesion, intensidad } from '../../utils/plan.js'

// Un entrenamiento de Mi plan: datos por sesión (calorías para el peso indicado e intensidad,
// que define cuánto suma a la meta semanal), sesiones registradas y acciones.
// Quitar pide confirmar en la misma tarjeta, porque se pierden las sesiones registradas
function TarjetaPlan({ entrada, pesoKg, onRegistrar, onQuitar }) {
  const [confirmando, setConfirmando] = useState(false)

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
          <Boton variante="secundario" tamano="compacto" onClick={onQuitar}>
            Sí, quitar
          </Boton>
          <Boton variante="secundario" tamano="compacto" onClick={() => setConfirmando(false)}>
            Cancelar
          </Boton>
        </div>
      ) : (
        <Boton variante="secundario" tamano="compacto" onClick={() => setConfirmando(true)} className="self-start">
          Quitar del plan<span className="sr-only"> {entrada.titulo}</span>
        </Boton>
      )}
    </article>
  )
}

export default TarjetaPlan
