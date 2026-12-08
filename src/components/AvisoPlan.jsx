import Aviso from './Aviso.jsx'

// Avisos del guardado de Mi plan: datos guardados dañados o un cambio que no se pudo guardar
function AvisoPlan({ invalido, sinGuardar }) {
  return (
    <>
      {invalido && (
        <Aviso titulo="No pudimos leer tu plan guardado">
          Los datos guardados en este navegador estaban dañados, así que empezamos un plan nuevo.
        </Aviso>
      )}
      {sinGuardar && (
        <Aviso tipo="error" titulo="No se pudo guardar el cambio">
          Este navegador no permite guardar datos para este sitio. Verás el cambio mientras no cierres
          la página, pero se perderá después.
        </Aviso>
      )}
    </>
  )
}

export default AvisoPlan
