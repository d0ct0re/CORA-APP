export default function Avatar({ name, training }) {
  const initial = (name || '?').replace(/\s*\(.*\)\s*/g, '').trim().charAt(0).toUpperCase()
  return (
    <div
      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
        training ? 'bg-amber-600 ring-2 ring-amber-200' : 'bg-primary'
      }`}
      title={name}
    >
      {initial}
    </div>
  )
}
