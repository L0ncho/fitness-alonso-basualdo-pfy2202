import Boton from '../Boton.jsx'
import { formatearFecha, formatearSesiones } from '../../utils/formato.js'

// Sesiones realizadas de un entrenamiento del plan, la última fecha y el botón para registrar la
// de hoy. La región anuncia el nuevo total al registrar
function RegistroSesion({ titulo, sesiones, onRegistrar }) {
  const ultima = sesiones.at(-1)

  return (
    <div className="flex flex-wrap items-center gap-3">
      <p aria-live="polite" className="text-texto">
        <span className="font-semibold">{formatearSesiones(sesiones.length)}</span>
        {ultima && <span className="text-texto-suave"> · última: {formatearFecha(ultima)}</span>}
      </p>
      <Boton tamano="compacto" onClick={onRegistrar}>
        Registrar sesión de hoy<span className="sr-only"> de {titulo}</span>
      </Boton>
    </div>
  )
}

export default RegistroSesion
