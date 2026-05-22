const variants = {
  en_curso: 'bg-badge-green-bg text-badge-green-text',
  riesgo: 'bg-badge-yellow-bg text-badge-yellow-text',
  alta: 'bg-badge-red-bg text-badge-red-text',
  media: 'bg-badge-yellow-bg text-badge-yellow-text',
  baja: 'bg-input text-slate-500',
  gerencial: 'border border-primary text-primary bg-primary-light',
  operador: 'border border-amber-500 text-amber-700 bg-amber-50',
  default: 'bg-input text-text-secondary',
}

export default function Badge({ children, variant = 'default', dot, className = '' }) {
  const cls = variants[variant] || variants.default
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${cls} ${className}`}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  )
}
