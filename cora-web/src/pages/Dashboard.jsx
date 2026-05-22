import { useEffect, useState } from 'react'
import { AlertTriangle, Users, MapPin, CheckCircle2, Target } from 'lucide-react'
import { fetchGerenteDashboard } from '../services/firestoreDashboard.js'
import { mockDashboard } from '../mocks/data.js'
import MetricCard from '../components/ui/MetricCard.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import ProgressBar from '../components/ui/ProgressBar.jsx'

function estadoVariant(e) {
  if (e === 'En curso') return 'en_curso'
  if (e === 'Riesgo medio') return 'riesgo'
  return 'default'
}

export default function Dashboard() {
  const [data, setData] = useState(mockDashboard)
  const [source, setSource] = useState('demo')

  const load = async () => {
    try {
      const d = await fetchGerenteDashboard()
      setData(d)
      setSource(d._source || 'firebase')
    } catch {
      setData(mockDashboard)
      setSource('demo')
    }
  }

  useEffect(() => {
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  const alerta = data.alertas?.[0]
  const m = data.metricas || mockDashboard.metricas
  const proyectos = data.proyectos || mockDashboard.proyectos
  const app = data.appMobil || mockDashboard.appMobil

  return (
    <div className="space-y-6">
      <p className="text-xs text-text-muted">
        {source === 'firebase' ? '● Datos en vivo desde Firestore (piam0de)' : '○ Modo demo — configura cora-web/.env'}
      </p>

      {alerta && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border-l-4 border-amber-400 bg-alert-bg px-4 py-3"
          style={{ borderLeftColor: '#f59e0b' }}
        >
          <div className="flex gap-3 items-start">
            <AlertTriangle className="w-5 h-5 text-badge-yellow-text shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-text-primary">
                {alerta.proyecto} está tomando {alerta.desviacion}% más tiempo del esperado.
              </p>
              <p className="text-xs text-text-muted mt-1">Revisa tiempos y asignación de operarios.</p>
            </div>
          </div>
          <Button type="button" className="shrink-0">
            Revisar
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard icon={Users} value={m.operariosActivos} label="Operarios activos" change="hoy" />
        <MetricCard icon={MapPin} value={m.areasAtendidas} label="Áreas atendidas" change="hoy" />
        <MetricCard icon={CheckCircle2} value={m.limpiezasCompletas} label="Limpiezas completas" change="hoy" />
        <MetricCard icon={Target} value={`${m.cumplimiento}%`} label="Cumplimiento" sublabel="meta 90%" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-card border border-card-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-text-primary">Proyectos activos</h2>
            <Button type="button">+ Nuevo proyecto</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-text-muted border-b border-card-border">
                  <th className="pb-3 font-semibold">CLIENTE</th>
                  <th className="pb-3 font-semibold">PLANTA</th>
                  <th className="pb-3 font-semibold">OPERARIOS</th>
                  <th className="pb-3 font-semibold">CUMPLIMIENTO</th>
                  <th className="pb-3 font-semibold">ALERTAS</th>
                  <th className="pb-3 font-semibold">ESTADO</th>
                </tr>
              </thead>
              <tbody>
                {proyectos.map((p, i) => (
                  <tr key={i} className="border-b border-card-border last:border-0">
                    <td className="py-3 font-medium text-text-primary">{p.cliente}</td>
                    <td className="py-3 text-text-secondary">{p.planta}</td>
                    <td className="py-3">
                      <span className="inline-flex w-8 h-8 rounded-full bg-primary text-white text-xs font-bold items-center justify-center">
                        {p.operarios}
                      </span>
                    </td>
                    <td className="py-3">
                      <ProgressBar value={p.cumplimiento} />
                    </td>
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1 text-badge-yellow-text">
                        <AlertTriangle className="w-4 h-4" />
                        {p.alertas}
                      </span>
                    </td>
                    <td className="py-3">
                      <Badge variant={estadoVariant(p.estado)} dot>
                        {p.estado}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-sidebar rounded-xl p-6 text-white">
          <h2 className="text-lg font-bold">App móvil del operario</h2>
          <p className="text-sm text-sidebar-text mt-1">Vista en vivo (Firestore)</p>
          <div className="mt-4 mx-auto max-w-[220px] rounded-2xl border-4 border-white/20 bg-[#0f1c1c] overflow-hidden shadow-xl">
            <div className="flex justify-between px-3 py-2 text-[10px] text-white/70">
              <span>9:41</span>
              <span>100%</span>
            </div>
            <div className="px-3 pb-4 pt-1">
              <p className="text-sm font-semibold">Hola, {app.operario}</p>
              <Badge variant="en_curso" className="mt-1">
                Turno activo
              </Badge>
              <p className="text-[10px] text-sidebar-text mt-3 uppercase tracking-wide">Zona en curso</p>
              <p className="text-sm font-bold text-sidebar-active-text">{app.zona}</p>
              <p className="text-2xl font-mono text-primary mt-1">{app.cronometro}</p>
              <div className="flex gap-2 mt-3">
                <button type="button" className="flex-1 py-2 rounded-lg bg-white/10 text-xs">
                  Foto
                </button>
                <button type="button" className="flex-1 py-2 rounded-lg bg-primary text-xs font-semibold">
                  Terminar
                </button>
              </div>
              <p className="text-[10px] text-sidebar-text mt-4 uppercase">Pendientes</p>
              <ul className="mt-1 space-y-1">
                {app.pendientes.map((z) => (
                  <li key={z} className="text-xs flex justify-between items-center bg-white/5 rounded px-2 py-1.5">
                    <span>{z}</span>
                    <span className="text-primary">▶</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
