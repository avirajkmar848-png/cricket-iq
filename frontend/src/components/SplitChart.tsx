type Point = {
  label: string
  value: number
  /** Explicit colour for this row; wins over `colorOf`. */
  color?: string
}

type Props = {
  data: Point[]
  valueLabel: string
  format: (value: number) => string
  colorOf?: (label: string) => string | undefined
}

const DEFAULT_BAR = '#e8b33c'

export default function SplitChart({ data, valueLabel, format, colorOf }: Props) {
  if (data.length === 0) {
    return (
      <p className="mt-4 rounded-lg border border-line bg-ink-900 p-6 text-sm text-dim">
        No data for these filters.
      </p>
    )
  }

  const max = Math.max(...data.map((point) => point.value), 1)

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-line bg-ink-900">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
          {valueLabel}
        </span>
        <span className="text-[10px] text-mute tabular-nums">
          {data.length} {data.length === 1 ? 'row' : 'rows'}
        </span>
      </div>

      <ul className="divide-y divide-line">
        {data.map((point) => {
          const width =
            point.value > 0 ? Math.max(2, (point.value / max) * 100) : 0
          const colour = point.color ?? colorOf?.(point.label) ?? DEFAULT_BAR

          return (
            <li
              key={point.label}
              className="flex items-center gap-3 px-4 py-2"
            >
              <span
                className="w-31 shrink-0 truncate text-[12px] text-dim sm:w-46"
                title={point.label}
              >
                {point.label}
              </span>

              <span className="flex h-2 min-w-0 flex-1 items-center overflow-hidden rounded-full bg-ink-850">
                <span
                  className="h-full rounded-full"
                  style={{ width: `${width}%`, background: colour }}
                />
              </span>

              <span className="w-14 shrink-0 text-right font-display text-[13px] font-semibold text-chalk tabular-nums">
                {format(point.value)}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}