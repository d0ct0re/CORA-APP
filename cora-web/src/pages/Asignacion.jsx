import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { OPERARIO_PASSWORD } from '../data/operariosCatalog.js'
import Button from '../components/ui/Button.jsx'
import {
  assignZonasToOperario,
  ensureCatalogoZonas,
  fetchAsignacionOperario,
  fetchOperarios,
  fetchZonas,
  isAsignacionReady,
} from '../services/asignacionFirestore.js'

function groupByProyecto(zonas) {
  const map = new Map()
  zonas.forEach((z) => {
    const key = z.proyectoId || 'general'
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(z)
  })
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export default function Asignacion() {
  const location = useLocation()
  const [operarios, setOperarios] = useState([])
  const [zonas, setZonas] = useState([])
  const [operarioId, setOperarioId] = useState('')
  const [selectedZonaIds, setSelectedZonaIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  const ready = isAsignacionReady()

  const loadBase = useCallback(async () => {
    if (!ready) {
      setError('Firebase no configurado. Revisa cora-web/.env')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [ops, zs] = await Promise.all([fetchOperarios(), fetchZonas()])
      setOperarios(ops)
      setZonas(zs)
      const pre = location.state?.operarioId
      if (pre && ops.some((o) => o.id === pre)) setOperarioId(pre)
      else if (!operarioId && ops.length) setOperarioId(ops[0].id)
    } catch (e) {
      setError(e?.message || 'No se pudo cargar datos')
    } finally {
      setLoading(false)
    }
  }, [ready, operarioId])

  const loadAsignacion = useCallback(async (id) => {
    if (!id || !ready) return
    const { zonaIds } = await fetchAsignacionOperario(id)
    setSelectedZonaIds(zonaIds)
  }, [ready])

  useEffect(() => {
    loadBase()
  }, [loadBase])

  useEffect(() => {
    if (location.state?.operarioId) setOperarioId(location.state.operarioId)
  }, [location.state?.operarioId])

  useEffect(() => {
    if (operarioId) loadAsignacion(operarioId)
  }, [operarioId, loadAsignacion])

  const operarioSel = operarios.find((o) => o.id === operarioId)
  const grupos = useMemo(() => groupByProyecto(zonas), [zonas])

  const toggleZona = (zonaId) => {
    setSelectedZonaIds((prev) =>
      prev.includes(zonaId) ? prev.filter((id) => id !== zonaId) : [...prev, zonaId]
    )
  }

  const onInitCatalogo = async () => {
    setMsg('')
    setError('')
    try {
      await ensureCatalogoZonas()
      setMsg('Catálogo creado: Baño Norte, Oficina Gerencia, Pasillo Principal (proyecto rockwell_norte)')
      await loadBase()
    } catch (e) {
      setError(e?.message || 'Error al crear catálogo')
    }
  }

  const onGuardar = async () => {
    if (!operarioId) return
    setSaving(true)
    setMsg('')
    setError('')
    try {
      await assignZonasToOperario(operarioId, selectedZonaIds)
      setMsg(
        `Asignación guardada para ${operarioSel?.nombre || 'operario'}: ${selectedZonaIds.length} espacio(s). ` +
          'En la app móvil verá solo esas zonas al iniciar sesión.'
      )
    } catch (e) {
      setError(e?.message || 'No se pudo guardar. Publica firestore.rules en Firebase Console.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-card border border-card-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-text-primary mb-1">Asignar espacios por operario</h2>
        <p className="text-sm text-text-muted mb-4">
          Lo que guardes aquí se refleja en la app móvil: cada operario solo ve sus zonas (m², tiempo máximo, fotos y cronómetro).
          Operarios: <code className="text-xs">operarioN.cora@gmail.com</code> · {OPERARIO_PASSWORD}
        </p>

        {!ready && (
          <p className="text-sm text-badge-red-text">Configura Firebase en cora-web/.env e inicia sesión como gestor.</p>
        )}

        <div className="flex flex-wrap gap-3 mb-4">
          <Button type="button" variant="outline" onClick={onInitCatalogo} disabled={!ready}>
            Crear catálogo base (3 espacios)
          </Button>
          <Button type="button" variant="outline" onClick={loadBase} disabled={loading}>
            Actualizar lista
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-text-muted">Cargando operarios y zonas…</p>
        ) : (
          <>
            <label className="block text-xs font-semibold text-text-secondary mb-1">OPERARIO</label>
            <select
              value={operarioId}
              onChange={(e) => setOperarioId(e.target.value)}
              className="w-full max-w-md rounded-lg border border-card-border bg-white px-3 py-2.5 text-sm mb-2"
            >
              {operarios.map((o) => (
                <option key={o.email} value={o.id} disabled={!o.listo}>
                  {o.nombre} — {o.email}
                  {!o.listo ? ' (entrar primero en app)' : ''}
                </option>
              ))}
            </select>
            {operarios.some((o) => !o.listo) && (
              <p className="text-xs text-text-muted mb-4">
                Los marcados «entrar primero en app» aún no tienen UID en Firestore; deben hacer login una vez en la app móvil.
              </p>
            )}
            {operarios.filter((o) => o.listo).length === 0 && (
              <p className="text-sm text-text-muted mb-4">
                Ningún operario ha iniciado sesión en la app todavía.
              </p>
            )}

            <p className="text-xs font-semibold text-text-secondary mb-2">ESPACIOS A ASIGNAR</p>
            {zonas.length === 0 ? (
              <p className="text-sm text-text-muted">Pulsa «Crear catálogo base» para tener espacios disponibles.</p>
            ) : (
              <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
                {grupos.map(([proyectoId, lista]) => (
                  <div key={proyectoId}>
                    <p className="text-xs font-bold text-primary uppercase tracking-wide mb-2">
                      Proyecto: {proyectoId.replace(/_/g, ' ')}
                    </p>
                    <ul className="space-y-2">
                      {lista.map((z) => (
                        <li key={z.id}>
                          <label className="flex items-start gap-3 p-3 rounded-lg border border-card-border hover:bg-canvas cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedZonaIds.includes(z.id)}
                              onChange={() => toggleZona(z.id)}
                              className="mt-1"
                            />
                            <span>
                              <span className="font-medium text-text-primary">{z.nombre}</span>
                              <span className="block text-xs text-text-muted">
                                {z.tipo} · {z.superficieM2} m² · máx. {z.tiempoMaxMinutos} min
                              </span>
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3 items-center">
              <Button
                type="button"
                onClick={onGuardar}
                disabled={!ready || saving || !operarioId || !operarios.find((o) => o.id === operarioId)?.listo}
              >
                {saving ? 'Guardando…' : 'Guardar asignación'}
              </Button>
              <span className="text-sm text-text-muted">{selectedZonaIds.length} seleccionada(s)</span>
            </div>
          </>
        )}

        {msg && <p className="mt-4 text-sm text-green-700">{msg}</p>}
        {error && <p className="mt-4 text-sm text-badge-red-text">{error}</p>}
      </div>

      <div className="bg-canvas border border-card-border rounded-xl p-4 text-sm text-text-muted">
        <strong className="text-text-primary">Flujo recomendado:</strong>
        <ol className="list-decimal ml-5 mt-2 space-y-1">
          <li>Publica <code className="text-xs">firestore.rules</code> en Firebase Console.</li>
          <li>Crea el catálogo base (una vez).</li>
          <li>Elige operario (ej. Juan Pérez) y marca solo «Baño Norte».</li>
          <li>Guardar → Juan entra en la app y ve únicamente Baño Norte.</li>
          <li>Fotos y tiempos quedan en <code className="text-xs">registros</code>; el dashboard web los muestra.</li>
        </ol>
      </div>
    </div>
  )
}
