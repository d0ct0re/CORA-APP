import { useCallback, useEffect, useState } from 'react'
import { IdCard, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import MetricCard from '../components/ui/MetricCard.jsx'
import Badge from '../components/ui/Badge.jsx'
import { OPERARIO_PASSWORD } from '../data/operariosCatalog.js'
import { fetchUsuariosUnificados, listenUsuarios } from '../services/operariosFirestore.js'
import { isFirebaseConfigured } from '../lib/firebase.js'

export default function Usuarios() {
  const navigate = useNavigate()
  const [lista, setLista] = useState([])
  const [gerente, setGerente] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    const unsub = listenUsuarios(({ gerente: g, todos }) => {
      setGerente(g)
      setLista(todos)
      setLoading(false)
    })
    return () => unsub()
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { gerente: g, todos } = await fetchUsuariosUnificados()
      setGerente(g)
      setLista(todos)
    } catch (e) {
      setError(e?.message || 'No se pudo cargar')
    } finally {
      setLoading(false)
    }
  }, [])

  const operadores = lista.filter((u) => u.rol === 'operario')
  const metrics = {
    total: lista.length,
    gerenciales: lista.filter((u) => u.rol === 'gerente').length,
    operadores: operadores.length,
    activosFirestore: lista.filter((u) => u.enFirestore !== false && u.uid).length,
  }

  return (
    <div className="space-y-6">
      <div className="bg-primary-light border border-primary/30 rounded-xl p-4 text-sm text-text-primary">
        <strong>Mismos usuarios que la app móvil y Firebase.</strong> Operarios: correo{' '}
        <code className="text-xs">operarioN.cora@gmail.com</code> · contraseña{' '}
        <code className="text-xs">{OPERARIO_PASSWORD}</code>. Gestor:{' '}
        <code className="text-xs">d0ct0renomah@gmail.com</code>.
      </div>

      {!isFirebaseConfigured() && (
        <p className="text-sm text-badge-red-text">Configura Firebase en cora-web/.env para ver estado en vivo.</p>
      )}

      <div className="flex flex-wrap gap-3 items-center">
        <Button type="button" variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className="w-4 h-4 inline mr-1" />
          Actualizar
        </Button>
        <Button type="button" variant="outline" onClick={() => navigate('/asignacion')}>
          Ir a asignación de espacios
        </Button>
      </div>

      {error && <p className="text-sm text-badge-red-text">{error}</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard value={metrics.total} label="Total (catálogo)" />
        <MetricCard value={metrics.gerenciales} label="Gestor" />
        <MetricCard value={metrics.operadores} label="Operarios" />
        <MetricCard value={metrics.activosFirestore} label="Con perfil Firestore" />
      </div>

      {gerente && (
        <div className="bg-card border border-card-border rounded-xl p-4">
          <h3 className="text-sm font-bold text-text-primary mb-2">Gestor del sistema</h3>
          <p className="text-sm">
            {gerente.nombre} — <span className="text-text-muted">{gerente.email}</span>
          </p>
          <p className="text-xs text-text-muted mt-1">{gerente.estadoAuth}</p>
        </div>
      )}

      <div className="bg-card border border-card-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4">15 operarios (app + base de datos)</h2>
        {loading ? (
          <p className="text-sm text-text-muted">Cargando…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-text-muted border-b border-card-border">
                  <th className="pb-2 font-semibold">#</th>
                  <th className="pb-2 font-semibold">NOMBRE</th>
                  <th className="pb-2 font-semibold">CORREO</th>
                  <th className="pb-2 font-semibold">EDAD</th>
                  <th className="pb-2 font-semibold">EXP.</th>
                  <th className="pb-2 font-semibold">ESTADO</th>
                  <th className="pb-2 font-semibold">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {operadores.map((u) => (
                  <tr key={u.email} className="border-b border-card-border last:border-0">
                    <td className="py-2 text-text-muted">{u.numero}</td>
                    <td className="py-2 font-medium">{u.nombre}</td>
                    <td className="py-2 text-xs text-text-muted">{u.email}</td>
                    <td className="py-2">{u.edad}</td>
                    <td className="py-2">{u.anios_exp ?? u.aniosExperiencia}</td>
                    <td className="py-2">
                      <Badge variant={u.uid ? 'baja' : 'media'}>{u.estadoAuth}</Badge>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        className="text-primary text-xs font-semibold hover:underline inline-flex items-center gap-1 mr-3"
                        onClick={() =>
                          navigate('/perfil-trabajador', { state: { preselectEmail: u.email } })
                        }
                      >
                        <IdCard className="w-3.5 h-3.5" /> Perfil
                      </button>
                      {u.uid && (
                        <button
                          type="button"
                          className="text-primary text-xs font-semibold hover:underline"
                          onClick={() => navigate('/asignacion', { state: { operarioId: u.uid } })}
                        >
                          Asignar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-text-muted mt-4">
          Los usuarios se crean en Firebase Authentication con los scripts del repo. La web no inventa correos @cora.app.
        </p>
      </div>
    </div>
  )
}
