import { Link } from 'react-router'
import Aviso from '../components/Aviso.jsx'
import AvisoPlan from '../components/AvisoPlan.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import ResumenProgreso from '../components/plan/ResumenProgreso.jsx'
import TarjetaPlan from '../components/plan/TarjetaPlan.jsx'
import { usePlan } from '../hooks/usePlan.js'
import { clasesEnlaceBoton } from '../styles/clases.js'
import { resumenProgreso } from '../utils/plan.js'

// Mi plan: los entrenamientos elegidos, sus sesiones y el progreso. No consulta la API: los datos
// están en el plan guardado en este navegador
function MiPlan() {
  const { plan, invalido, sinGuardar, quitar, registrarSesionHoy } = usePlan()

  return (
    <section>
      <TituloPagina texto="Mi plan" />
      <h1>Mi plan</h1>
      <p className="mb-6 max-w-[65ch] text-texto-suave">
        Tu plan se guarda en este navegador: no necesitas una cuenta, pero no se comparte con otros
        dispositivos ni navegadores.
      </p>
      <AvisoPlan invalido={invalido} sinGuardar={sinGuardar} />

      {plan.length === 0 ? (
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
      ) : (
        <>
          <ResumenProgreso resumen={resumenProgreso(plan)} />
          <ul className="grid gap-4 md:grid-cols-2">
            {plan.map((entrada) => (
              <li key={entrada.id}>
                <TarjetaPlan
                  entrada={entrada}
                  onRegistrar={() => registrarSesionHoy(entrada.id)}
                  onQuitar={() => quitar(entrada.id)}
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
