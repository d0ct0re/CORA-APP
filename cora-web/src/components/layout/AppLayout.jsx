import { NavLink, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { Timer, LayoutDashboard, ClipboardList, Users, Calculator, Image, UserCog, FileText } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore.js'
import { auth } from '../../lib/firebase.js'
import Topbar from './Topbar.jsx'

const nav = [
  { to: '/dashboard', label: 'Panel', icon: LayoutDashboard },
  { to: '/task', label: 'Task', icon: ClipboardList },
  { to: '/usuarios', label: 'Usuarios', icon: Users },
  { to: '/cotizacion', label: 'Cotización', icon: Calculator },
  { to: '/evidencias', label: 'Evidencias', icon: Image },
  { to: '/asignacion', label: 'Asignación', icon: UserCog },
  { to: '/reportes', label: 'Reportes', icon: FileText },
]

const titles = {
  '/dashboard': ['Panel de Control', 'Resumen operativo en tiempo real'],
  '/task': ['Task', 'Configura un proyecto de limpieza, zonas y operarios'],
  '/usuarios': ['Usuarios', 'Crea y gestiona los usuarios del sistema'],
  '/perfil-trabajador': ['Perfil del trabajador', 'Datos, edad, experiencia y trabajo esperado (sin comparar baremos entre edades)'],
  '/cotizacion': ['Cotización', 'Estimar personal y costo con simulación Monte Carlo'],
  '/evidencias': ['Revisión de Evidencias', 'Pendientes de revisión'],
  '/asignacion': ['Asignación de Operarios', 'Distribuir personal por prioridad y disponibilidad'],
  '/reportes': ['Reportes para Clientes', 'Generar PDF con métricas de cumplimiento'],
}

export default function AppLayout() {
  const token = useAppStore((s) => s.token)
  const nombre = useAppStore((s) => s.nombre)
  const logout = useAppStore((s) => s.logout)
  const navigate = useNavigate()
  const location = useLocation()
  if (!token) {
    return <Navigate to="/login" replace />
  }

  const [title, subtitle] = titles[location.pathname] || ['CORA', 'Inteligencia operativa']

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="w-sidebar shrink-0 bg-sidebar flex flex-col text-white">
        <div className="p-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <Timer className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-lg leading-tight">CORA</div>
              <div className="text-[10px] text-sidebar-text tracking-wide">INTELIGENCIA OPERATIVA</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors border-l-2 ${
                  isActive
                    ? 'bg-sidebar-active-bg text-sidebar-active-text border-primary'
                    : 'text-sidebar-text border-transparent hover:bg-white/5'
                }`
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 text-xs text-sidebar-text border-t border-white/10">
          <div className="text-white/90">Conectado como</div>
          <div className="text-sidebar-active-text font-medium truncate">{nombre || 'Gerente Operativo'}</div>
          <button
            type="button"
            className="mt-3 text-sidebar-text hover:text-white underline"
            onClick={async () => {
              if (auth) await signOut(auth).catch(() => {})
              logout()
              navigate('/login', { replace: true })
            }}
          >
            Cerrar sesión
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={title} subtitle={subtitle} />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
