import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Task from './pages/Task.jsx'
import Usuarios from './pages/Usuarios.jsx'
import Cotizacion from './pages/Cotizacion.jsx'
import Evidencias from './pages/Evidencias.jsx'
import Asignacion from './pages/Asignacion.jsx'
import Reportes from './pages/Reportes.jsx'
import PerfilTrabajador from './pages/PerfilTrabajador.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="task" element={<Task />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="perfil-trabajador" element={<PerfilTrabajador />} />
        <Route path="cotizacion" element={<Cotizacion />} />
        <Route path="evidencias" element={<Evidencias />} />
        <Route path="asignacion" element={<Asignacion />} />
        <Route path="reportes" element={<Reportes />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
