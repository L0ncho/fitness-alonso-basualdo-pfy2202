import { Link } from 'react-router'
import TituloPagina from '../components/TituloPagina.jsx'
import { ESLOGAN, NOMBRE_SITIO } from '../config/sitio.js'
import { clasesEnlaceBoton } from '../styles/clases.js'

function Inicio() {
  return (
    <section className="rounded-2xl border border-borde bg-superficie px-6 py-8 md:px-10 md:py-12">
      <TituloPagina />
      <h1>Te damos la bienvenida a {NOMBRE_SITIO}</h1>
      <p className="mb-2 font-titulos text-lg font-semibold text-texto">{ESLOGAN}</p>
      <p className="mb-6 max-w-[60ch] text-texto-suave">
        Elige entrenamientos de cardio, fuerza, HIIT o flexibilidad, revisa sus ejercicios con
        series, repeticiones y calorías estimadas, y arma tu plan: registra cada sesión que
        completes y sigue tu progreso.
      </p>
      <Link to="/entrenamientos" className={clasesEnlaceBoton}>
        Explorar entrenamientos
      </Link>
    </section>
  )
}

export default Inicio
