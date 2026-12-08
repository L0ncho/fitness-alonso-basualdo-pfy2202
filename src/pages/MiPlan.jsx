import { useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import Aviso from '../components/Aviso.jsx'
import AvisoPlan from '../components/AvisoPlan.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import FormularioPeso from '../components/plan/FormularioPeso.jsx'
import ResumenProgreso from '../components/plan/ResumenProgreso.jsx'
import TarjetaPeso from '../components/plan/TarjetaPeso.jsx'
import TarjetaPlan from '../components/plan/TarjetaPlan.jsx'
import { usePeso } from '../hooks/usePeso.js'
import { usePlan } from '../hooks/usePlan.js'
import { ahora } from '../services/reloj.js'
import { clasesEnlaceBoton } from '../styles/clases.js'
import { minutosMetaSemana, resumenProgreso } from '../utils/plan.js'

// Mi plan: los entrenamientos elegidos, sus sesiones y el progreso. No consulta la API: los datos
// están en el plan guardado en este navegador. El peso se muestra como un dato más del progreso y
// se cambia con un formulario que se despliega bajo la fila
function MiPlan() {
  const { plan, invalido, sinGuardar, quitar, registrarSesionHoy } = usePlan()
  const { peso, pesoCalculo, sinGuardar: pesoSinGuardar, guardar, usarReferencia } = usePeso()
  const [editandoPeso, setEditandoPeso] = useState(false)
  const refBotonPeso = useRef(null)
  const refTitulo = useRef(null)
  const idFormularioPeso = useId()

  // Al cerrar el formulario el foco vuelve al botón que lo abrió
  function cerrarPeso() {
    setEditandoPeso(false)
    refBotonPeso.current?.focus()
  }

  // Al quitar un entrenamiento su tarjeta desaparece: el foco pasa al título de la página
  function quitarEntrenamiento(id) {
    quitar(id)
    refTitulo.current?.focus()
  }

  const tarjetaPeso = (
    <TarjetaPeso
      peso={peso}
      editando={editandoPeso}
      idFormulario={idFormularioPeso}
      refBoton={refBotonPeso}
      onEditar={() => setEditandoPeso((abierto) => !abierto)}
    />
  )

  const formularioPeso = editandoPeso && (
    <FormularioPeso
      id={idFormularioPeso}
      peso={peso}
      onGuardar={guardar}
      onUsarReferencia={usarReferencia}
      onCerrar={cerrarPeso}
    />
  )

  return (
    <section>
      <TituloPagina texto="Mi plan" />
      <h1 ref={refTitulo} tabIndex={-1}>
        Mi plan
      </h1>
      <p className="mb-6 max-w-[65ch] text-texto-suave">
        Tu plan se guarda en este navegador: no necesitas una cuenta, pero no se comparte con otros
        dispositivos ni navegadores.
      </p>
      <AvisoPlan invalido={invalido} sinGuardar={sinGuardar} />
      {pesoSinGuardar && (
        <Aviso tipo="error" titulo="No se pudo guardar tu peso">
          Este navegador no permite guardar datos para este sitio: el peso se usará solo mientras no
          cierres la página.
        </Aviso>
      )}

      {plan.length === 0 ? (
        <>
          {/* Sin plan no hay progreso, pero el peso se puede indicar igual: lo usa el detalle */}
          <div className="mb-6">
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{tarjetaPeso}</dl>
            {formularioPeso}
          </div>
          <Aviso
            titulo="Tu plan está vacío"
            acciones={
              <Link to="/entrenamientos" className={clasesEnlaceBoton}>
                Ver entrenamientos
              </Link>
            }
          >
            Abre un entrenamiento y elige «Agregar a mi plan» para empezar a registrar tus sesiones.
          </Aviso>
        </>
      ) : (
        <>
          <ResumenProgreso
            resumen={resumenProgreso(plan, pesoCalculo)}
            minutosSemana={minutosMetaSemana(plan, new Date(ahora()))}
            tarjetaPeso={tarjetaPeso}
            formularioPeso={formularioPeso}
          />
          <ul className="grid gap-4 md:grid-cols-2">
            {plan.map((entrada) => (
              <li key={entrada.id}>
                <TarjetaPlan
                  entrada={entrada}
                  pesoKg={pesoCalculo}
                  onRegistrar={() => registrarSesionHoy(entrada.id)}
                  onQuitar={() => quitarEntrenamiento(entrada.id)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default MiPlan
