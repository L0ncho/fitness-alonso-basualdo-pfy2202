import Boton from '../Boton.jsx'
import { PESO_REFERENCIA_KG } from '../../utils/entrenamientos.js'
import { formatearPeso } from '../../utils/formato.js'

// Dato "Tu peso" con el mismo aspecto que los totales del progreso (va dentro de un dl). El botón
// abre el formulario; refBoton permite devolverle el foco al cerrarlo
function TarjetaPeso({ peso, editando, idFormulario, refBoton, onEditar }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-borde bg-superficie p-4">
      <dt className="text-sm text-texto-suave">Tu peso</dt>
      <dd aria-live="polite" className="text-2xl font-bold text-texto">
        {formatearPeso(peso ?? PESO_REFERENCIA_KG)}
        {peso === null && <span className="text-sm font-normal text-texto-suave"> (referencia)</span>}
      </dd>
      <dd className="mt-auto">
        <Boton
          ref={refBoton}
          variante="secundario"
          tamano="compacto"
          aria-expanded={editando}
          aria-controls={editando ? idFormulario : undefined}
          onClick={onEditar}
        >
          {peso === null ? 'Indicar mi peso' : 'Cambiar'}
        </Boton>
      </dd>
    </div>
  )
}

export default TarjetaPeso
