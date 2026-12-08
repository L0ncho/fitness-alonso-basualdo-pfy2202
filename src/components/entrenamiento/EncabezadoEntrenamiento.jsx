import EtiquetasEntrenamiento from '../EtiquetasEntrenamiento.jsx'

// Datos del entrenamiento bajo el h1 de la página: categoría, nivel y descripción
function EncabezadoEntrenamiento({ entrenamiento }) {
  return (
    <div className="mb-6">
      <div className="mb-3">
        <EtiquetasEntrenamiento categoria={entrenamiento.categoria} nivel={entrenamiento.nivel} />
      </div>
      <p className="max-w-[65ch] text-texto">{entrenamiento.descripcion}</p>
    </div>
  )
}

export default EncabezadoEntrenamiento
