import { BarChart as RBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

export default function BarChart({ data, dataKey = 'valor', nameKey = 'nombre' }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RBarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <XAxis dataKey={nameKey} tick={{ fontSize: 11 }} stroke="#8fa89e" />
          <YAxis tick={{ fontSize: 11 }} stroke="#8fa89e" />
          <Tooltip />
          <Bar dataKey={dataKey} fill="#22c98a" radius={[4, 4, 0, 0]} />
        </RBarChart>
      </ResponsiveContainer>
    </div>
  )
}
