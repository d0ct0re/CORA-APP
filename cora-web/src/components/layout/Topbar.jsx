import { Search } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore.js'

export default function Topbar({ title, subtitle }) {
  const vistaGerente = useAppStore((s) => s.vistaGerente)
  const setVistaGerente = useAppStore((s) => s.setVistaGerente)
  const nombre = useAppStore((s) => s.nombre)

  const initial = (nombre || 'G').charAt(0).toUpperCase()

  return (
    <header className="min-h-topbar h-14 shrink-0 bg-white border-b border-card-border flex items-center justify-between px-6">
      <div>
        <h1 className="text-lg font-bold text-text-primary leading-tight">{title}</h1>
        <p className="text-sm text-text-muted">{subtitle}</p>
      </div>
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center rounded-lg border border-card-border bg-input px-3 py-2 w-56 focus-within:border-primary">
          <Search className="w-4 h-4 text-text-muted mr-2" />
          <input
            type="search"
            placeholder="Buscar..."
            className="bg-transparent text-sm outline-none flex-1 text-text-primary placeholder:text-text-muted"
          />
        </div>
        <div className="flex items-center rounded-full border border-card-border p-0.5 bg-input">
          <button
            type="button"
            onClick={() => setVistaGerente(true)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
              vistaGerente ? 'bg-primary text-white' : 'text-text-secondary'
            }`}
          >
            Vista Gerente
          </button>
          <button
            type="button"
            onClick={() => setVistaGerente(false)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors border ${
              !vistaGerente ? 'bg-white border-primary text-primary' : 'text-text-secondary border-transparent'
            }`}
          >
            Vista Operario
          </button>
        </div>
        <div
          className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center text-sm font-bold"
          title={nombre || 'Usuario'}
        >
          {initial}
        </div>
      </div>
    </header>
  )
}
