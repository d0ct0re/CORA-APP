import { useState } from 'react'
import { Download } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import api from '../services/api.js'

const clientes = ['Rockwell', 'UANL', 'Cliente nuevo']

export default function Reportes() {
  const [cliente, setCliente] = useState(clientes[0])
  const [periodo, setPeriodo] = useState('Abril 2026')
  const [preview, setPreview] = useState(null)

  const generar = async () => {
    try {
      const { data } = await api.get('/reportes/preview', { params: { cliente, periodo } })
      setPreview(data)
    } catch {
      setPreview({
        cumplimiento: 94,
        tiempoPromedio: '12 min',
        areasCriticas: ['Baños planta norte', 'Pasillo principal'],
        operarios: 8,
      })
    }
  }

  const pdf = async () => {
    try {
      const res = await api.post('/reportes/pdf', { cliente, periodo }, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `reporte-${cliente}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      alert('Backend PDF no disponible (modo demo).')
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="bg-card border border-card-border rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-text-primary">Configuración del reporte</h2>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">CLIENTE</label>
          <select
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          >
            {clientes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">PERIODO</label>
          <input
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            placeholder="Abril 2026"
          />
        </div>
        <Button type="button" onClick={generar} variant="outline" className="w-full">
          Vista previa
        </Button>
        <Button type="button" onClick={pdf} className="w-full flex items-center justify-center gap-2">
          <Download className="w-4 h-4" /> Generar reporte PDF
        </Button>
      </div>

      <div className="bg-sidebar rounded-xl p-6 text-white">
        <h2 className="text-lg font-bold">Vista previa</h2>
        {!preview && <p className="text-sm text-sidebar-text mt-4">Genera vista previa o PDF desde la izquierda.</p>}
        {preview && (
          <div className="mt-6 space-y-4">
            <div>
              <p className="text-xs text-sidebar-text uppercase tracking-wide">Cumplimiento general</p>
              <p className="text-5xl font-bold text-white mt-1">{preview.cumplimiento}%</p>
              <p className="text-sm text-sidebar-text mt-2">
                {cliente} · {periodo}
              </p>
            </div>
            <ul className="space-y-3 text-sm border-t border-white/10 pt-4">
              <li className="flex justify-between">
                <span className="text-sidebar-text">Tiempo promedio respuesta</span>
                <span className="font-semibold">{preview.tiempoPromedio}</span>
              </li>
              <li>
                <span className="text-sidebar-text">Áreas críticas</span>
                <ul className="mt-1 list-disc list-inside text-white/90">
                  {(preview.areasCriticas || []).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </li>
              <li className="flex justify-between">
                <span className="text-sidebar-text">Operarios involucrados</span>
                <span className="font-semibold">{preview.operarios}</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
