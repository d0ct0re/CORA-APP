export default function Button({ children, variant = 'primary', className = '', type = 'button', ...props }) {
  const base =
    'inline-flex items-center justify-center font-semibold rounded-lg px-5 py-2.5 text-sm transition-colors disabled:opacity-50'
  const styles =
    variant === 'primary'
      ? 'bg-primary text-white hover:bg-primary-dark'
      : variant === 'outline'
        ? 'border border-card-border text-text-secondary hover:bg-input'
        : 'bg-input text-text-primary border border-card-border hover:border-primary'
  return (
    <button type={type} className={`${base} ${styles} ${className}`} {...props}>
      {children}
    </button>
  )
}
