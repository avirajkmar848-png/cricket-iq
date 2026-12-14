import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type Props = {
  data: { label: string; value: number }[]
  valueLabel: string
  format: (value: number) => string
}

export default function SplitChart({ data, valueLabel, format }: Props) {
  if (data.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
        No data for these filters.
      </p>
    )
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
      <ResponsiveContainer width="100%" height={data.length * 44 + 32}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 32, bottom: 4, left: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
          <XAxis type="number" stroke="#64748b" tick={{ fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="label"
            width={190}
            stroke="#64748b"
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            formatter={(value) => [format(Number(value)), valueLabel]}
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #1e293b',
              borderRadius: 8,
              fontSize: 12,
            }}
          />
          <Bar dataKey="value" fill="#34d399" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}