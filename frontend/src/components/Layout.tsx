import { NavLink, Outlet } from 'react-router-dom'
import PlayerSearch from './PlayerSearch' 

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/leaderboards', label: 'Leaderboards' },
  { to: '/players', label: 'Players' },
  { to: '/compare', label: 'Compare' },
  { to: '/head-to-head', label: 'Head-to-head' },
  { to: '/partnerships', label: 'Partnerships' },
]

export default function Layout() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
          <NavLink to="/" className="text-lg font-bold tracking-tight">
            Cricket IQ
          </NavLink>

          <nav className="flex gap-4 text-sm">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  isActive
                    ? 'text-emerald-400'
                    : 'text-slate-400 hover:text-slate-200'
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <PlayerSearch/>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}