import { useId } from 'react'
import Ejercicio from './Ejercicio.jsx'

// Rutina del entrenamiento: lista ordenada, porque los ejercicios se hacen en ese orden
function ListaEjercicios({ ejercicios }) {
  const idTitulo = useId()

  return (
    <section aria-labelledby={idTitulo}>
      <h2 id={idTitulo}>Ejercicios</h2>
      {ejercicios.length === 0 ? (
        <p className="text-texto-suave">Este entrenamiento todavía no tiene ejercicios.</p>
      ) : (
        // role="list": Safari quita la semántica de lista a un ol sin números
        <ol role="list" className="flex flex-col gap-3">
          {ejercicios.map((ejercicio) => (
            <li key={ejercicio.id}>
              <Ejercicio ejercicio={ejercicio} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

export default ListaEjercicios
