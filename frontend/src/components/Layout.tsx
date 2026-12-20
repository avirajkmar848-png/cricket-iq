import { NavLink, Outlet } from 'react-router-dom'
import PlayerSearch from './PlayerSearch'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/players', label: 'Players' },
  { to: '/teams', label: 'Teams' },
  { to: '/compare', label: 'Compare' },
  { to: '/head-to-head', label: 'Head-to-head' },
  { to: '/explore', label: 'Explore' },
]

function BallMark() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="9.25" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 2.75v18.5" stroke="currentColor" strokeWidth="1" strokeDasharray="1.4 2.2" />
      <path
        d="M7.4 4.7a9.25 9.25 0 0 0 0 14.6M16.6 4.7a9.25 9.25 0 0 1 0 14.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        opacity="0.5"
      />
    </svg>
  )
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-ink-950">
            <header className="sticky top-0 z-30 border-b border-line bg-ink-950/85 backdrop-blur">
               <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2">
          <NavLink
            to="/"
            className="flex shrink-0 items-center gap-2.5 py-1.5 text-accent"
          >
            <BallMark />
            <span className="font-display text-[17px] font-semibold uppercase tracking-[0.16em] text-chalk">
              Cricket IQ
            </span>
          </NavLink>

                    <nav className="order-last flex w-full items-center gap-0.5 overflow-x-auto pb-1 lg:order-none lg:w-auto lg:overflow-visible lg:pb-0">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `relative whitespace-nowrap px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-widest transition-colors ${
                    isActive
                      ? 'text-accent after:absolute after:inset-x-2.5 after:bottom-0 after:h-[1.5px] after:rounded-full after:bg-accent'
                      : 'text-mute hover:text-chalk'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

                    <div className="ml-auto min-w-0 flex-1 sm:flex-none">
            <PlayerSearch className="w-full sm:w-64" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-[11px] text-mute sm:flex-row sm:items-center sm:justify-between">
          <p className="uppercase tracking-[0.14em]">
            Cricket IQ · IPL 2008–2026
          </p>
          <p>
            Ball-by-ball data from{' '}
            <a
              href="https://cricsheet.org"
              className="text-dim underline decoration-line-strong underline-offset-2 hover:text-accent"
            >
              Cricsheet
            </a>{' '}
            (ODbL). Crests and colours are an independent design, not official marks.
          </p>
        </div>
      </footer>
    </div>
  )
}