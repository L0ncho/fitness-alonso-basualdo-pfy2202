import { useEffect, useId, useRef, useState } from 'react'
import Boton from '../Boton.jsx'
import { PESO_REFERENCIA_KG } from '../../utils/entrenamientos.js'
import { formatearPeso } from '../../utils/formato.js'
import { convertirPeso, PESO_MAXIMO_KG, PESO_MINIMO_KG } from '../../utils/perfil.js'

const clasesCampo =
  'w-28 rounded-lg border border-borde bg-superficie px-3 py-2 text-texto aria-invalid:border-peligro'

// Formulario desplegable para indicar el peso, abierto desde TarjetaPeso. Al abrirse lleva el foco
// al campo. Guardar un peso válido, "Usar 70 kg" o "Cancelar" lo cierran (onCerrar devuelve el
// foco a la tarjeta). Un peso inválido deja el formulario abierto con el error asociado al campo
function FormularioPeso({ id, peso, onGuardar, onUsarReferencia, onCerrar }) {
  const idCampo = useId()
  const idAyuda = useId()
  const idError = useId()
  const refCampo = useRef(null)
  const [texto, setTexto] = useState(peso === null ? '' : String(peso).replace('.', ','))
  const [error, setError] = useState(null)

  useEffect(() => {
    refCampo.current.focus()
  }, [])

  function enviar(evento) {
    evento.preventDefault()
    const nuevoPeso = convertirPeso(texto)
    if (nuevoPeso === null) {
      setError(`Escribe un peso entre ${PESO_MINIMO_KG} y ${PESO_MAXIMO_KG} kg, con un decimal como máximo.`)
      return
    }
    onGuardar(nuevoPeso)
    onCerrar()
  }

  function usarReferencia() {
    onUsarReferencia()
    onCerrar()
  }

  return (
    <form
      id={id}
      noValidate
      aria-label="Tu peso"
      onSubmit={enviar}
      className="mt-3 rounded-xl border border-borde bg-superficie p-4"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={idCampo} className="font-semibold text-texto">
            Peso (kg)
          </label>
          <input
            ref={refCampo}
            id={idCampo}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={texto}
            onChange={(evento) => setTexto(evento.target.value)}
            aria-invalid={error !== null}
            aria-describedby={error === null ? idAyuda : `${idError} ${idAyuda}`}
            className={clasesCampo}
          />
        </div>
        <Boton type="submit">
          Guardar
        </Boton>
        {peso !== null && (
          <Boton variante="secundario" onClick={usarReferencia}>
            Usar {formatearPeso(PESO_REFERENCIA_KG)}
          </Boton>
        )}
        <Boton variante="secundario" onClick={onCerrar}>
          Cancelar
        </Boton>
      </div>
      {error && (
        <p id={idError} role="alert" className="mt-2 font-semibold text-peligro">
          {error}
        </p>
      )}
      <p id={idAyuda} className="mt-2 text-sm text-texto-suave">
        Opcional: solo se usa para estimar las calorías y no sale de este navegador.
      </p>
    </form>
  )
}

export default FormularioPeso
