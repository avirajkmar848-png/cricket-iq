import { Link } from 'react-router-dom'
import PlayerAvatar from './PlayerAvatar'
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
    <section className="rounded-lg border border-line bg-ink-900">
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mute">
          {title}
        </h2>
        <Link
          to={href}
          className="text-[11px] text-dim transition-colors hover:text-accent"
        >
          View all →
        </Link>
      </div>

      <ol className="divide-y divide-line">
        {rows.map((row, index) => (
          <li key={row.id}>
            <Link
              to={`/players/${row.id}`}
              className="group flex items-center gap-3 px-4 py-2.5"
            >
              <span className="w-4 shrink-0 font-display text-[13px] font-semibold text-mute tabular-nums group-hover:text-accent">
                {index + 1}
              </span>
              <PlayerAvatar name={row.name} size={26} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-chalk">
                {row.name}
              </span>
              <span className="font-display text-[15px] font-semibold text-dim tabular-nums group-hover:text-chalk">
                {format(row.value)}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <p className="border-t border-line px-4 py-2.5 text-[10px] text-mute">
        {footnote}
      </p>
    </section>
  )
}