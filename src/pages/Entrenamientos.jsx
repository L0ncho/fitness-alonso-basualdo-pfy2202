import { Link, useSearchParams } from 'react-router'
import Boton from '../components/Boton.jsx'
import EstadoConsulta from '../components/EstadoConsulta.jsx'
import TituloPagina from '../components/TituloPagina.jsx'
import FiltroCategoria from '../components/entrenamientos/FiltroCategoria.jsx'
import TarjetaEntrenamiento from '../components/entrenamientos/TarjetaEntrenamiento.jsx'
import { useEntrenamientos } from '../hooks/useEntrenamientos.js'
import {
  filtrarEntrenamientos,
  normalizarCategoria,
  textoResultadoFiltro,
  TODAS,
} from '../utils/entrenamientos.js'

const SALIDA = { to: '/', texto: 'Volver al inicio' }
const PARAMETRO_CATEGORIA = 'categoria'

function Entrenamientos() {
  const { datos: entrenamientos, cargando, error, reintentar } = useEntrenamientos()
  // El filtro vive en la URL (?categoria=fuerza): se puede compartir y sobrevive a la recarga.
  // Un valor desconocido se trata como "todas"
  const [parametros, setParametros] = useSearchParams()
  const categoria = normalizarCategoria(parametros.get(PARAMETRO_CATEGORIA))
  // Estado derivado: la lista filtrada se calcula, no se guarda
  const entrenamientosFiltrados = entrenamientos ? filtrarEntrenamientos(entrenamientos, categoria) : []

  // replace: cambiar el filtro no agrega entradas al historial ("Volver" no recorre filtros)
  function cambiarCategoria(nuevaCategoria) {
    setParametros(
      (actuales) => {
        const siguientes = new URLSearchParams(actuales)
        if (nuevaCategoria === TODAS) {
          siguientes.delete(PARAMETRO_CATEGORIA)
        } else {
          siguientes.set(PARAMETRO_CATEGORIA, nuevaCategoria)
        }
        return siguientes
      },
      { replace: true },
    )
  }

  return (
    <section>
      <TituloPagina texto="Entrenamientos" />
      <h1>Entrenamientos</h1>
      <p className="mb-6 max-w-[60ch] text-texto-suave">
        Elige un entrenamiento según la categoría, el nivel y el tiempo que tienes disponible.
      </p>

      <EstadoConsulta
        cargando={cargando}
        error={error}
        reintentar={reintentar}
        salida={SALIDA}
        textoCargando="Cargando entrenamientos…"
        vacio={
          entrenamientos?.length === 0 && {
            titulo: 'Sin entrenamientos disponibles',
            texto: 'Por ahora no hay entrenamientos para mostrar. Vuelve a intentarlo en unos momentos.',
            acciones: (
              <>
                <Boton onClick={reintentar}>Reintentar</Boton>
                <Link to={SALIDA.to}>{SALIDA.texto}</Link>
              </>
            ),
          }
        }
      >
        {entrenamientos?.length > 0 && (
          <>
            <FiltroCategoria categoria={categoria} onCambiar={cambiarCategoria} />
            <p aria-live="polite" className="mb-4 text-sm text-texto-suave">
              {textoResultadoFiltro(entrenamientosFiltrados.length, entrenamientos.length)}
            </p>

            {entrenamientosFiltrados.length === 0 ? (
              <p className="text-texto">
                No hay entrenamientos en esta categoría.{' '}
                <Link to="/entrenamientos" replace>
                  Ver todos los entrenamientos
                </Link>
              </p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {entrenamientosFiltrados.map((entrenamiento) => (
                  <li key={entrenamiento.id}>
                    <TarjetaEntrenamiento entrenamiento={entrenamiento} />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </EstadoConsulta>
    </section>
  )
}

export default Entrenamientos
