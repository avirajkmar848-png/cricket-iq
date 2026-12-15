type Props = {
  label: string
  value: string
}

export default function StatCard({ label, value }: Props) {
  return (
    <div className="rounded-lg border border-line bg-ink-900 px-4 py-3.5">
      <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-mute">
        {label}
      </p>
      <p className="mt-1.5 font-display text-[27px] font-semibold leading-none text-chalk tabular-nums">
        {value}
      </p>
    </div>
  )
}