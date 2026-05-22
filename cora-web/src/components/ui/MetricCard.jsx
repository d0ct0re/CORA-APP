export default function MetricCard({ icon: Icon, value, label, change, sublabel }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-6">
      {Icon && <Icon className="w-6 h-6 text-primary mb-3" />}
      <div className="text-3xl font-bold text-text-primary">{value}</div>
      <div className="text-sm text-text-muted mt-1">{label}</div>
      {change != null && (
        <div className="text-xs text-primary font-semibold mt-2">{change}</div>
      )}
      {sublabel && <div className="text-xs text-text-muted mt-1">{sublabel}</div>}
    </div>
  )
}
