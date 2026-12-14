import { Link } from 'react-router-dom'
import { fmtInt } from '../lib/format'

type Row = {
  id: number
  name: string
  value: number
}

type Props = {
  title: string
  rows: Row[]
  footnote: string
  href: string
  format?: (value: number) => string
}

export default function TopFiveCard({
  title,
  rows,
  footnote,
  href,
  format = fmtInt,
}: Props) {
  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </h2>
        <Link to={href} className="text-xs text-emerald-400 hover:underline">
          View all →
        </Link>
      </div>

      <ol className="mt-2 divide-y divide-slate-800">
        {rows.map((row, index) => (
          <li key={row.id}>
            <Link
              to={`/players/${row.id}`}
              className="flex items-center gap-3 py-2.5 text-sm transition-colors hover:text-emerald-400"
            >
              <span className="w-5 text-xs tabular-nums text-slate-500">
                {index + 1}
              </span>
              <span className="flex-1 truncate font-medium">{row.name}</span>
              <span className="tabular-nums text-slate-300">
                {format(row.value)}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-[11px] text-slate-500">{footnote}</p>
    </section>
  )
}