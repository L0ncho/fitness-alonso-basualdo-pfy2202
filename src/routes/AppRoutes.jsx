import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import Layout from '../components/Layout.jsx'

// Cada página se descarga recién cuando se visita su ruta
const Inicio = lazy(() => import('../pages/Inicio.jsx'))
const Entrenamientos = lazy(() => import('../pages/Entrenamientos.jsx'))
// Incluye Apollo: se descarga junto con la página, solo al abrir un entrenamiento
const Entrenamiento = lazy(() => import('../pages/Entrenamiento.jsx'))
const MiPlan = lazy(() => import('../pages/MiPlan.jsx'))
const NoEncontrado = lazy(() => import('../pages/NoEncontrado.jsx'))

function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="entrenamientos" element={<Entrenamientos />} />
        <Route path="entrenamientos/:id" element={<Entrenamiento />} />
        <Route path="mi-plan" element={<MiPlan />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  )
}

export default AppRoutes
