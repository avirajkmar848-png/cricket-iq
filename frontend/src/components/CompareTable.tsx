import type { Leader } from '../api/types'

export type CompareRowConfig<Stats> = {
  key: string
  label: string
  format: (stats: Stats) => string
  /** false or omitted = context only, no winner */
  scored?: boolean
  /** metric is meaningless for this player, e.g. bowling avg with 0 wickets */
  unavailable?: (stats: Stats) => boolean
}

type Props<Stats> = {
  a: { name: string; stats: Stats | null }
  b: { name: string; stats: Stats | null }
  rows: CompareRowConfig<Stats>[]
  leaders: Partial<Record<string, Leader>>
}

const CELL = 'px-4 py-3 text-right tabular-nums'

export default function CompareTable<Stats>({
  a,
  b,
  rows,
  leaders,
}: Props<Stats>) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-800">
      <table className="w-full text-sm">
        <thead className="bg-slate-900 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3 text-left font-semibold">Metric</th>
            <th className="px-4 py-3 text-right font-semibold">{a.name}</th>
            <th className="px-4 py-3 text-right font-semibold">{b.name}</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-800">
                    {rows.map((row) => {
            const aOff = !a.stats || (row.unavailable?.(a.stats) ?? false)
            const bOff = !b.stats || (row.unavailable?.(b.stats) ?? false)
            const leader =
              row.scored && !aOff && !bOff ? leaders[row.key] : undefined
            const aCell = a.stats && !aOff ? row.format(a.stats) : '—'
            const bCell = b.stats && !bOff ? row.format(b.stats) : '—'

            const cellClass = (side: 'a' | 'b', off: boolean) =>
              `${CELL} ${
                off
                  ? 'text-slate-600'
                  : leader === side
                    ? 'font-semibold text-emerald-400'
                    : 'text-slate-300'
              }`

            return (
              <tr key={row.key} className="hover:bg-slate-900/60">
                <td className="px-4 py-3 text-slate-400">{row.label}</td>
                <td className={cellClass('a', aOff)}>{aCell}</td>
                <td className={cellClass('b', bOff)}>{bCell}</td>
              </tr>
            )
          })}

        </tbody>
      </table>
    </div>
  )
}