import { Link } from 'react-router-dom'

type Entry = {
  to: string
  title: string
  body: string
  meta: string
}

const ENTRIES: Entry[] = [
  {
    to: '/explore/partnerships',
    title: 'Partnerships',
    body: 'Every stand of 50 or more, rebuilt from the ball stream rather than stored as a total.',
    meta: '2,398 stands of 50+',
  },
    {
    to: '/explore/chase-pressure',
    title: 'Chase pressure',
    body: 'How often a chase is won from each position — by required rate, wickets in hand, and the steepest escapes.',
        meta: '21,364 situations',
  },
  {
    to: '/explore/records',
    title: 'Records',
    body: 'Highest totals, biggest individual innings, best bowling figures and the largest wins.',
    meta: 'Six all-time lists',
  },
    {
    to: '/explore/seasons',
    title: 'Seasons',
    body: 'Every final since 2008 — the champion, the runner-up, the venue and the winning margin.',
    meta: '19 finals, 8 champions',
  },

]

export default function ExplorePage() {
  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-chalk">
          Explore
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-dim">
          The questions that do not belong on a single player or team page.
        </p>
      </header>

      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line">
        {ENTRIES.map((entry) => (
          <li key={entry.to}>
            <Link
              to={entry.to}
              className="group flex items-start gap-4 bg-ink-950 px-5 py-4 transition-colors hover:bg-ink-900"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <p className="font-display text-lg font-semibold text-chalk group-hover:text-accent">
                    {entry.title}
                  </p>
                  <span className="text-[11px] text-mute tabular-nums">
                    {entry.meta}
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-mute">
                  {entry.body}
                </p>
              </div>

              <span className="mt-1 text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-accent">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>

  
    </div>
  )
}
