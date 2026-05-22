import { useState } from 'react'
import { FileText, AlertTriangle, Plus, X } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/ui/Button.jsx'
import { simularCotizacion } from '../simulation/simulador.js'

const TIPOS_AREA = ['Baño', 'Ventanas', 'Pisos', 'Oficinas', 'Nave', 'Pasillo']

const defaultTiempos = {
  Baño: [45, 52, 60, 38, 55],
  Ventanas: [30, 40, 35],
  Pisos: [20, 25, 22, 28],
  Oficinas: [15, 18, 20],
  Nave: [120, 90, 100],
  Pasillo: [25, 30],
}

export default function Cotizacion() {
  const [cliente, setCliente] = useState('')
  const [areas, setAreas] = useState([])
  const [tipo, setTipo] = useState(TIPOS_AREA[0])
  const [m2, setM2] = useState('')
  const [tmaxArea, setTmaxArea] = useState('')
  const [Tmax, setTmax] = useState(480)
  const [resultado, setResultado] = useState(null)
  const [tiemposPorTipo, setTiemposPorTipo] = useState(defaultTiempos)

  const agregarArea = () => {
    const m = parseFloat(m2)
    const tm = parseFloat(tmaxArea) || 240
    if (!m || m <= 0) return
    setAreas((a) => [...a, { tipo, m2: m, tmax: tm }])
    setM2('')
    setTmaxArea('')
  }

  const calcular = async () => {
    let tiempos = tiemposPorTipo
    try {
      const { data } = await api.get('/zonas/tiempos', { params: { tipo: tipo.toLowerCase() } })
      if (data?.tiempos?.length) {
        tiempos = { ...tiempos, [tipo]: data.tiempos }
        setTiemposPorTipo(tiempos)
      }
    } catch {
      /* mock */
    }
    if (!areas.length) return
    const res = simularCotizacion({ areas, Tmax, tiemposPorTipo: tiempos, Nsim: 1000 })
    setResultado(res)
    try {
      await api.post('/cotizaciones/simular', { areas, Tmax, cliente })
    } catch {
      /* mock */
    }
  }

  const mejorCumplimiento = resultado?.tabla?.length
    ? Math.max(...resultado.tabla.map((r) => r.cumplimiento))
    : 0

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="bg-card border border-card-border rounded-xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-text-primary">Datos del cliente</h2>
        <p className="text-sm text-text-muted">Completa los campos para generar la estimación</p>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">NOMBRE DEL CLIENTE</label>
          <input
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            className="w-full rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
            placeholder="Cliente"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-2">ÁREAS A ATENDER</label>
          <div className="flex flex-wrap gap-2 items-end">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="rounded-lg border border-card-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {TIPOS_AREA.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="m²"
              value={m2}
              onChange={(e) => setM2(e.target.value)}
              className="w-24 rounded-lg border border-card-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <input
              type="number"
              placeholder="Tmax min"
              value={tmaxArea}
              onChange={(e) => setTmaxArea(e.target.value)}
              className="w-28 rounded-lg border border-card-border bg-input px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <Button type="button" onClick={agregarArea} className="flex items-center gap-1">
              <Plus className="w-4 h-4" /> Agregar
            </Button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">TMAX TOTAL (MINUTOS) PARA SIMULACIÓN</label>
          <input
            type="number"
            value={Tmax}
            onChange={(e) => setTmax(Number(e.target.value) || 0)}
            className="w-full max-w-xs rounded-lg border border-card-border bg-input px-3.5 py-2.5 text-sm outline-none focus:border-primary"
          />
        </div>
        <ul className="space-y-2">
          {areas.map((a, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg bg-input border border-card-border px-3 py-2 text-sm">
              <span>
                {a.tipo} · {a.m2} m² · Tmax {a.tmax} min
              </span>
              <button type="button" onClick={() => setAreas((x) => x.filter((_, j) => j !== i))} className="text-text-muted hover:text-badge-red-text">
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
        <Button type="button" onClick={calcular} className="flex items-center gap-2" disabled={!areas.length}>
          <FileText className="w-4 h-4" /> Calcular estimación
        </Button>
        {resultado && !resultado.ks.aprobado && (
          <p className="text-xs text-badge-yellow-text">Nota: muestra KS no aprobada (uso académico del generador).</p>
        )}
      </div>

      <div className="bg-card border border-card-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-text-primary">Resultado estimado</h2>
        <p className="text-sm text-text-muted mt-1">Promedio de 1000 simulaciones</p>
        {!resultado && (
          <p className="text-sm text-text-muted mt-8 py-12 text-center border border-dashed border-card-border rounded-lg">
            Calcula la estimación para ver resultados
          </p>
        )}
        {resultado && (
          <div className="mt-6 space-y-4">
            <p className="text-sm">
              Cumplimiento global (1 operario, Tmax):{' '}
              <strong className="text-primary">{resultado.cumplimientoPct}%</strong>
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-text-muted border-b border-card-border">
                    <th className="pb-2 font-semibold">OPERARIOS</th>
                    <th className="pb-2 font-semibold">CUMPLIMIENTO</th>
                    <th className="pb-2 font-semibold">COSTO MENSUAL</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.tabla.map((row) => (
                    <tr key={row.operarios} className="border-b border-card-border">
                      <td className="py-2 font-medium">{row.operarios}</td>
                      <td className="py-2">{row.cumplimiento}%</td>
                      <td className="py-2">${row.costoMensual.toLocaleString('es-MX')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {mejorCumplimiento < 85 && (
              <div className="flex gap-2 items-start rounded-lg bg-alert-bg border border-alert-border px-3 py-2 text-sm text-badge-yellow-text">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>Considera asignar un operario extra para acercarte al 85% de cumplimiento.</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
