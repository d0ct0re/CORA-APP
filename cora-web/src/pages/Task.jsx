import { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import { publicarAsignacionProyecto, subscribeOperariosTask } from '../services/taskFirestore.js'
import { isFirebaseConfigured } from '../lib/firebase.js'

const TIPOS = ['Baños', 'Ventanas', 'Pisos', 'Oficinas', 'Nave', 'Pasillo']

export default function Task() {
  const [proyectoNuevo, setProyectoNuevo] = useState('')
  const [areaTotal, setAreaTotal] = useState('')
  const [tipoZona, setTipoZona] = useState(TIPOS[0])
  const [areaZona, setAreaZona] = useState('')
  const [zonas, setZonas] = useState([])
  const [operarios, setOperarios] = useState([])
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [publishing, setPublishing] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const unsub = subscribeOperariosTask((ops) => {
      setOperarios(ops)
      setSelectedIds((prev) => {
        const next = new Set()
        ops.forEach((o) => {
          if (prev.has(o.uid)) next.add(o.uid)
        })
        if (next.size === 0 && ops.length) ops.forEach((o) => next.add(o.uid))
        return next
      })
    })
    return unsub
  }, [])

  const nombreProyecto = proyectoNuevo.trim() || 'Sin nombre'
  const areaNum = parseFloat(areaTotal) || 0
  const sumZonas = zonas.reduce((a, z) => a + z.m2, 0)
  const selCount = selectedIds.size
  const promedioM2 = selCount > 0 && areaNum ? (areaNum / selCount).toFixed(1) : '—'

  const previewDistribucion = useMemo(() => {
    if (!selCount || !zonas.length) return []
    const ids = [...selectedIds]
    const map = new Map(ids.map((id) => [id, []]))
    zonas.forEach((z, i) => {
      const opId = ids[i % ids.length]
      map.get(opId).push(z)
    })
    return operarios
      .filter((o) => map.has(o.uid))
      .map((o) => ({
        nombre: o.nombre,
        zonas: map.get(o.uid),
      }))
  }, [zonas, selectedIds, operarios, selCount])

  const toggleOperario = (uid) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(uid)) next.delete(uid)
      else next.add(uid)
      return next
    })
  }

  const agregarZona = () => {
    const m2 = parseFloat(areaZona)
    if (!m2 || m2 <= 0) return
    setZonas((z) => [...z, { id: crypto.randomUUID(), tipo: tipoZona, m2 }])
    setAreaZona('')
  }

  const onPublicar = async () => {
    setMsg('')
    setError('')
    setPublishing(true)
    try {
      const result = await publicarAsignacionProyecto({
        nombreProyecto,
        areaTotalM2: areaNum,
        zonas,
        operarioIds: [...selectedIds],
      })
      setMsg(
        `Publicado: proyecto ${result.proyectoId}. ` +
          `${result.asignacionIds.length} asignación(es) en estado pendiente. ` +
          'Los operarios las verán al abrir la app.'
      )
    } catch (e) {
      setError(e?.message || 'Error al publicar. ¿Publicaste firestore.rules con proyectos y asignaciones?')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        {!isFirebaseConfigured() && (
          <p className="text-sm text-badge-red-text">Firebase no configurado en .env</p>
        )}

        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-bold text-text-primary mb-4">Proyecto a limpiar</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">NOMBRE DEL PROYECTO</label>
              <input
                value={proyectoNuevo}
                onChange={(e) => setProyectoNuevo(e.target.value)}
                className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
                placeholder="Ej. Rockwell — Planta Norte"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">ÁREA TOTAL (M²)</label>
              <input
                type="number"
                min="0"
                value={areaTotal}
                onChange={(e) => setAreaTotal(e.target.value)}
                className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-bold text-text-primary mb-4">Zonas a limpiar</h2>
          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex-1 min-w-[140px]">
              <label className="block text-xs font-semibold text-text-secondary mb-1">TIPO</label>
              <select
                value={tipoZona}
                onChange={(e) => setTipoZona(e.target.value)}
                className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm"
              >
                {TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-28">
              <label className="block text-xs font-semibold text-text-secondary mb-1">M²</label>
              <input
                type="number"
                value={areaZona}
                onChange={(e) => setAreaZona(e.target.value)}
                className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm"
              />
            </div>
            <Button type="button" onClick={agregarZona} className="flex items-center gap-1">
              <Plus className="w-4 h-4" /> Agregar
            </Button>
          </div>
          <ul className="mt-4 space-y-2">
            {zonas.map((z, i) => (
              <li key={z.id} className="flex items-center gap-3 rounded-lg border border-card-border bg-input px-3 py-2 text-sm">
                <span className="w-7 h-7 rounded-full bg-card-border flex items-center justify-center text-xs font-bold">{i + 1}</span>
                <span className="font-medium">{z.tipo}</span>
                <span className="text-text-muted">{z.m2} m²</span>
                <button type="button" className="ml-auto" onClick={() => setZonas((l) => l.filter((x) => x.id !== z.id))}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6">
          <h2 className="text-lg font-bold text-text-primary mb-2">Operarios en el proyecto</h2>
          <p className="text-xs text-text-muted mb-4">Lista en vivo desde Firestore (mismos usuarios que la app).</p>
          {operarios.length === 0 ? (
            <p className="text-sm text-text-muted">Nadie con sesión en app aún. Los operarios deben entrar una vez al móvil.</p>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {operarios.map((o) => (
                <li key={o.uid}>
                  <label className="flex items-center gap-3 p-3 rounded-lg border border-card-border cursor-pointer hover:bg-canvas">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(o.uid)}
                      onChange={() => toggleOperario(o.uid)}
                    />
                    <span>
                      <span className="font-medium text-text-primary">{o.nombre}</span>
                      <span className="block text-xs text-text-muted">{o.email}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <div className="bg-sidebar rounded-xl p-6 text-white">
          <h3 className="text-xs font-semibold text-sidebar-text uppercase">Resumen</h3>
          <p className="text-lg font-bold mt-2 truncate">{nombreProyecto}</p>
          <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
            <div>
              <div className="text-sidebar-text text-xs">Zonas</div>
              <div className="font-bold text-lg">{zonas.length}</div>
            </div>
            <div>
              <div className="text-sidebar-text text-xs">Operarios</div>
              <div className="font-bold text-lg">{selCount}</div>
            </div>
          </div>
          {previewDistribucion.length > 0 && (
            <div className="mt-4 text-xs text-sidebar-text space-y-2">
              <div className="font-semibold text-white">Distribución automática:</div>
              {previewDistribucion.map((p) => (
                <div key={p.nombre}>
                  {p.nombre}: {p.zonas.map((z) => `${z.tipo} ${z.m2}m²`).join(', ') || '—'}
                </div>
              ))}
            </div>
          )}
          <Button
            type="button"
            className="w-full mt-6"
            onClick={onPublicar}
            disabled={publishing || !zonas.length || !selCount || !proyectoNuevo.trim()}
          >
            {publishing ? 'Publicando…' : 'Publicar asignación'}
          </Button>
        </div>
        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">{msg}</p>}
        {error && <p className="text-sm text-badge-red-text bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        <p className="text-xs text-text-muted">
          Escribe en Firestore: <code>proyectos/…</code> y <code>asignaciones/…</code> (pendiente). La app Android lee la asignación del operario.
        </p>
      </div>
    </div>
  )
}
