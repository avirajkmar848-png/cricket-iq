import type { LeaderboardEntry } from '../api/types'
import { Link } from 'react-router-dom'

export type Column<Stats> = {
  key: string
  label: string
  render: (stats: Stats) => string
}

type Props<Stats> = {
  rows: LeaderboardEntry<Stats>[]
  columns: Column<Stats>[]
  highlight: string
}

export default function LeaderboardTable<Stats>({
  rows,
  columns,
  highlight,
}: Props<Stats>) {
  if (rows.length === 0) {
    return (
      <p className="mt-6 rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
        No qualifying players for these filters.
      </p>
    )
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">#</th>
            <th className="px-4 py-3 text-left font-semibold">Player</th>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-4 py-3 text-right font-semibold ${
                  column.key === highlight ? 'text-emerald-400' : ''
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
          {rows.map((row) => (
            <tr key={row.name} className="hover:bg-slate-900/60">
              <td className="px-4 py-3 text-slate-500">{row.rank}</td>
              <td className="px-4 py-3 font-medium">
  <Link to={`/players/${row.id}`} className="hover:text-emerald-400 hover:underline">
    {row.name}
  </Link>
</td>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-3 text-right tabular-nums ${
                    column.key === highlight
                      ? 'font-semibold text-emerald-400'
                      : 'text-slate-300'
                  }`}
                >
                  {column.render(row.stats)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}