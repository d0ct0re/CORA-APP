import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore.js'
import { loginGerente } from '../services/firestoreDashboard.js'
import { isFirebaseConfigured } from '../lib/firebase.js'
import Button from '../components/ui/Button.jsx'

export default function Login() {
  const navigate = useNavigate()
  const loginStore = useAppStore((s) => s.login)
  const token = useAppStore((s) => s.token)
  const [email, setEmail] = useState('d0ct0renomah@gmail.com')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (token) return <Navigate to="/dashboard" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Completa correo y contraseña')
      return
    }
    setLoading(true)
    try {
      const user = await loginGerente(email, password)
      loginStore(user.uid, user.displayName || email.split('@')[0], 'gerente')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg = err?.message || 'No se pudo iniciar sesión'
      if (!isFirebaseConfigured()) {
        setError('Falta configurar Firebase en cora-web/.env (ver CONEXION_FIREBASE.md)')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-card border border-card-border rounded-xl p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-white font-bold text-xl">
            C
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">CORA</h1>
            <p className="text-sm text-text-muted">Acceso gerentes · Firebase</p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">CORREO</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-card-border bg-white px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="gerente@cora.app"
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">CONTRASEÑA</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-card-border bg-white px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Mínimo 6 caracteres"
              autoComplete="current-password"
              required
            />
          </div>
          {error && <p className="text-sm text-badge-red-text">{error}</p>}
          <p className="text-xs text-text-muted">
            Primera vez: se crea tu cuenta de gerente en Firebase. Misma base que la app móvil.
          </p>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </div>
    </div>
  )
}
