import { useParams } from 'react-router'
import AvisoErrorConsulta from '../components/AvisoErrorConsulta.jsx'
import AvisoPlan from '../components/AvisoPlan.jsx'
import Boton from '../components/Boton.jsx'
import EstadoConsulta from '../components/EstadoConsulta.jsx'
import ProveedorApollo from '../components/ProveedorApollo.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import EncabezadoEntrenamiento from '../components/entrenamiento/EncabezadoEntrenamiento.jsx'
import ListaEjercicios from '../components/entrenamiento/ListaEjercicios.jsx'
import ResumenEntrenamiento from '../components/entrenamiento/ResumenEntrenamiento.jsx'
import { useDetalleEntrenamiento } from '../hooks/useDetalleEntrenamiento.js'
import { usePeso } from '../hooks/usePeso.js'
import { usePlan } from '../hooks/usePlan.js'
import { useVolver } from '../hooks/useVolver.js'
import { errorIdInvalido, TIPOS_ERROR } from '../utils/errores.js'
import { convertirEntero } from '../utils/ids.js'

const SALIDA = { to: '/entrenamientos', texto: 'Ver todos los entrenamientos' }
const TITULO_NO_ENCONTRADO = 'Entrenamiento no encontrado'

// Ejercicios, calorías y botón de Mi plan de un entrenamiento ya validado
function ContenidoEntrenamiento({ id }) {
  const { peso, pesoCalculo } = usePeso()
  const { datos: entrenamiento, cargando, error, reintentar } = useDetalleEntrenamiento(id, pesoCalculo)
  const { invalido, sinGuardar, estaEnPlan, agregar } = usePlan()

  const noEncontrado = error?.tipo === TIPOS_ERROR.noEncontrado
  const titulo = entrenamiento?.titulo ?? (noEncontrado ? TITULO_NO_ENCONTRADO : 'Entrenamiento')

  return (
    <>
      <TituloPagina texto={titulo} />
      <h1>{titulo}</h1>
      <AvisoPlan invalido={invalido} sinGuardar={sinGuardar} />

      <EstadoConsulta
        cargando={cargando}
        error={error}
        reintentar={reintentar}
        salida={SALIDA}
        textoCargando="Cargando ejercicios…"
      >
        {entrenamiento && (
          <>
            <EncabezadoEntrenamiento entrenamiento={entrenamiento} />
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_17rem] md:items-start">
              <ListaEjercicios ejercicios={entrenamiento.ejercicios} />
              <ResumenEntrenamiento
                entrenamiento={entrenamiento}
                peso={peso}
                enPlan={estaEnPlan(entrenamiento.id)}
                onAgregar={() => agregar(entrenamiento)}
              />
            </div>
          </>
        )}
      </EstadoConsulta>
    </>
  )
}

function Entrenamiento() {
  const { id: idTexto } = useParams()
  const id = convertirEntero(idTexto)
  const volver = useVolver('/entrenamientos')

  return (
    <section>
      <Boton variante="secundario" tamano="compacto" onClick={volver} className="mb-4">
        <span aria-hidden="true">←</span> Volver
      </Boton>

      {id === null ? (
        // Id inválido: no se consulta la API; se informa igual que un entrenamiento inexistente
        <>
          <TituloPagina texto={TITULO_NO_ENCONTRADO} />
          <h1>{TITULO_NO_ENCONTRADO}</h1>
          <AvisoErrorConsulta
            error={errorIdInvalido(`No existe un entrenamiento con el id «${idTexto}».`)}
            salida={SALIDA}
          />
        </>
      ) : (
        // key con el id normalizado: al cambiar de entrenamiento el contenido parte de cero
        // ("7" y "007" son el mismo entrenamiento)
        <ProveedorApollo>
          <ContenidoEntrenamiento key={id} id={id} />
        </ProveedorApollo>
      )}
    </section>
  )
}

export default Entrenamiento
