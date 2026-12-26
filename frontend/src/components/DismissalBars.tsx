import { fmt, fmtInt } from '../lib/format'
import type { DismissalCount } from '../api/types'

const KIND_LABELS: Record<string, string> = {
  bowled: 'Bowled',
  caught: 'Caught',
  lbw: 'LBW',
  stumped: 'Stumped',
  'caught and bowled': 'Caught & bowled',
  'hit wicket': 'Hit wicket',
  'run out': 'Run out',
  'obstructing the field': 'Obstructing the field',
  'retired out': 'Retired out',
  'retired hurt': 'Retired hurt',
  'timed out': 'Timed out',
}

function kindLabel(kind: string) {
  return KIND_LABELS[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1)
}

type Props = {
  rows: DismissalCount[]
}

/**
 * Horizontal ranked bars for how a batter was dismissed in a matchup.
 * Bar length is the share of all dismissals recorded in this duel.
 */
export default function DismissalBars({ rows }: Props) {
  const sorted = [...rows]
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.kind.localeCompare(b.kind))
  const total = sorted.reduce((sum, row) => sum + row.count, 0)

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          By dismissal type
        </span>
        <span className="text-[11px] tabular-nums text-mute">
          {fmtInt(total)} {total === 1 ? 'dismissal' : 'dismissals'}
        </span>
      </div>

      {sorted.length === 0 ? (
        <p className="px-4 py-8 text-sm text-mute">No dismissals recorded.</p>
      ) : (
        <ol className="space-y-3 px-4 py-4">
          {sorted.map((row, index) => {
            const share = total ? (row.count / total) * 100 : 0
            const isTop = index === 0

            return (
              <li key={row.kind}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span
                      className={`w-4 shrink-0 text-[11px] tabular-nums ${
                        isTop ? 'text-accent' : 'text-mute'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="truncate text-[12px] text-chalk">
                      {kindLabel(row.kind)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-dim">
                    {fmtInt(row.count)} · {fmt(share, 1)}%
                  </span>
                </div>

                <div className="ml-6 mt-1.5 h-2 overflow-hidden rounded-full bg-ink-850">
                  <div
                    className={`h-full rounded-full ${
                      isTop ? 'bg-accent' : 'bg-accent/55'
                    }`}
                    style={{ width: `${share}%` }}
                  />
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}