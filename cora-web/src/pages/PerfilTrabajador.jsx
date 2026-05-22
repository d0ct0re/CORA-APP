import { useEffect, useMemo, useState } from 'react'
import { User } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { calcularExpectativaLaboral } from '../lib/expectativaTrabajador.js'
import { fetchOperariosParaPerfil } from '../services/operariosFirestore.js'
import { OPERARIO_PASSWORD } from '../data/operariosCatalog.js'
import Button from '../components/ui/Button.jsx'

export default function PerfilTrabajador() {
  const location = useLocation()
  const navigate = useNavigate()
  const [lista, setLista] = useState([])
  const [selEmail, setSelEmail] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const ops = await fetchOperariosParaPerfil()
        setLista(ops)
        const pre = location.state?.preselectEmail || location.state?.preselectId
        if (pre && ops.some((o) => o.email === pre || o.id === pre || o.uid === pre)) {
          const found = ops.find((o) => o.email === pre || o.id === pre || o.uid === pre)
          setSelEmail(found?.email || ops[0]?.email)
        } else if (ops.length) {
          setSelEmail(ops[0].email)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [location.state])

  const seleccionado = useMemo(
    () => lista.find((u) => u.email === selEmail) || lista[0],
    [lista, selEmail]
  )

  const exp = useMemo(() => {
    if (!seleccionado) return null
    return calcularExpectativaLaboral({
      edad: seleccionado.edad,
      aniosExp: seleccionado.anios_exp ?? seleccionado.aniosExperiencia ?? 0,
      sexo: seleccionado.sexo,
      rol: seleccionado.rol || 'operario',
    })
  }, [seleccionado])

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <div className="xl:col-span-1 bg-card border border-card-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <User className="w-5 h-5 text-primary" />
          Trabajadores
        </h2>
        <p className="text-sm text-text-muted mt-1">
          Misma lista que la app móvil. Login: <code className="text-xs">{OPERARIO_PASSWORD}</code>
        </p>
        {loading ? (
          <p className="text-sm text-text-muted mt-4">Cargando…</p>
        ) : (
          <ul className="mt-4 space-y-2 max-h-[480px] overflow-y-auto">
            {lista.map((u) => (
              <li key={u.email}>
                <button
                  type="button"
                  onClick={() => setSelEmail(u.email)}
                  className={`w-full text-left rounded-lg border px-3 py-2.5 text-sm transition-colors ${
                    selEmail === u.email
                      ? 'border-primary bg-primary-light font-semibold'
                      : 'border-card-border bg-input hover:border-primary/50'
                  }`}
                >
                  <div className="text-text-primary">{u.nombre}</div>
                  <div className="text-xs text-text-muted">{u.email}</div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="xl:col-span-2 bg-card border border-card-border rounded-xl p-6">
        {seleccionado ? (
          <>
            <h2 className="text-xl font-bold text-text-primary">{seleccionado.nombre}</h2>
            <p className="text-sm text-text-muted">{seleccionado.email}</p>
            <p className="text-xs text-text-muted mt-1">{seleccionado.estadoAuth}</p>
            {seleccionado.uid && (
              <Button
                type="button"
                className="mt-4"
                onClick={() => navigate('/asignacion', { state: { operarioId: seleccionado.uid } })}
              >
                Asignar espacios a este operario
              </Button>
            )}
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-text-muted">Edad</dt>
                <dd className="text-text-primary font-medium">{seleccionado.edad ?? '—'} años</dd>
              </div>
              <div>
                <dt className="text-text-muted">Experiencia</dt>
                <dd className="text-text-primary font-medium">
                  {seleccionado.anios_exp ?? seleccionado.aniosExperiencia ?? 0} años
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Sexo</dt>
                <dd className="text-text-primary">{seleccionado.sexo}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Rol</dt>
                <dd className="text-text-primary">{(seleccionado.rol || 'operario') === 'gerente' ? 'Gerencial' : 'Operador'}</dd>
              </div>
            </dl>
            {exp && (
              <div className="mt-6 p-4 rounded-lg bg-canvas border border-card-border">
                <h3 className="font-semibold text-text-primary mb-2">Expectativa laboral</h3>
                <p className="text-sm text-text-secondary">{exp.resumen}</p>
                <ul className="mt-2 text-sm text-text-muted list-disc ml-5 space-y-1">
                  {exp.puntos?.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="text-text-muted">Sin operarios en catálogo.</p>
        )}
      </div>
    </div>
  )
}
