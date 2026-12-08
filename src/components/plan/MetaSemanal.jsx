import { useId } from 'react'
import { META_SEMANAL_MINUTOS } from '../../utils/plan.js'

// Barra con los colores del tema en lugar del gris del navegador: el fondo es el color de los
// bordes y el avance, el primario. Chrome y Safari usan ::-webkit-progress-bar y
// ::-webkit-progress-value (con appearance-none); Firefox usa el fondo del elemento y
// ::-moz-progress-bar
const clasesBarra =
  'mb-2 block h-3 w-full appearance-none overflow-hidden rounded-full border-0 bg-borde [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primario [&::-webkit-progress-bar]:bg-borde [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primario'

// Avance de la semana actual hacia la meta de actividad física de la OMS. La barra se llena hasta
// la meta; los minutos de más se siguen mostrando en el texto
function MetaSemanal({ minutos }) {
  const idTitulo = useId()
  const cumplida = minutos >= META_SEMANAL_MINUTOS

  return (
    <div className="mb-3 rounded-xl border border-borde bg-superficie p-4">
      <h3 id={idTitulo} className="mb-1 text-lg font-semibold text-texto">
        Meta semanal
      </h3>
      <p className="mb-2 text-texto">
        <span className="text-2xl font-bold">{minutos}</span> de {META_SEMANAL_MINUTOS} min esta semana
        {cumplida && <span className="font-semibold text-exito"> · ¡Meta cumplida!</span>}
      </p>
      <progress
        aria-labelledby={idTitulo}
        max={META_SEMANAL_MINUTOS}
        value={Math.min(minutos, META_SEMANAL_MINUTOS)}
        className={clasesBarra}
      />
      <p className="text-sm text-texto-suave">
        La OMS recomienda al menos {META_SEMANAL_MINUTOS} minutos semanales de actividad moderada. Cada
        minuto de actividad vigorosa cuenta doble y las sesiones de intensidad ligera (por ejemplo,
        Core, Yoga o estiramientos) no suman a la meta. La semana va de lunes a domingo.
      </p>
    </div>
  )
}

export default MetaSemanal
