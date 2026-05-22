import { useEffect, useState } from 'react'
import { Clock, Star } from 'lucide-react'
import api from '../services/api.js'
import { mockEvidencias } from '../mocks/data.js'
import Button from '../components/ui/Button.jsx'

export default function Evidencias() {
  const [items, setItems] = useState([])

  const load = async () => {
    try {
      const { data } = await api.get('/evidencias', { params: { estado: 'pendiente' } })
      setItems(Array.isArray(data) ? data : data.items || [])
    } catch {
      setItems(mockEvidencias)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const actuar = async (id, accion) => {
    try {
      await api.patch(`/evidencias/${id}`, { accion })
    } catch {
      /* mock */
    }
    setItems((list) => list.filter((e) => e.id !== id))
  }

  return (
    <div>
      <p className="text-sm text-text-muted mb-4">Pendientes de revisión ({items.length})</p>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {items.map((ev) => (
          <div key={ev.id} className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="grid grid-cols-2 h-36">
              <div className="bg-input flex items-center justify-center text-xs text-text-muted border-r border-card-border">
                Antes
              </div>
              <div className="bg-primary-light flex items-center justify-center text-xs text-badge-green-text">
                Después
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-bold text-text-primary">{ev.zona}</h3>
              <p className="text-sm text-text-muted">{ev.operario}</p>
              <div className="flex items-center gap-2 mt-2 text-xs text-text-secondary">
                <Clock className="w-4 h-4" />
                {ev.minutos} min · {ev.fecha}
              </div>
              <div className="flex gap-0.5 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${s <= (ev.calificacion || 0) ? 'text-amber-400 fill-amber-400' : 'text-card-border'}`}
                  />
                ))}
              </div>
              <div className="flex gap-2 mt-4">
                <Button type="button" className="flex-1 text-sm py-2" onClick={() => actuar(ev.id, 'aprobar')}>
                  ✓ Aprobar
                </Button>
                <Button type="button" variant="outline" className="flex-1 text-sm py-2" onClick={() => actuar(ev.id, 'rechazar')}>
                  ✗ Rechazar
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
