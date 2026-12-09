import { PAGES } from '../navigation'
import { StarIcon } from './ui'

// Little icons for each page in the navigation.
const ICONS = {
  overview: (
    <path d="M3 12 12 3l9 9M5 10v10h5v-6h4v6h5V10" />
  ),
  stash: (
    <path d="M12 3 20 9 17 21H7L4 9Z M4 9h16" />
  ),
  pity: (
    <path d="M12 3a9 9 0 1 0 9 9M12 7v5l3 3M21 3v6h-6" />
  ),
  planner: (
    <path d="M4 6h16v14H4Z M4 10h16 M8 3v5 M16 3v5 M8 14h3 M8 17h6" />
  ),
  settings: (
    <path d="M4 7c0-2 3.6-3 8-3s8 1 8 3-3.6 3-8 3-8-1-8-3Zm0 0v10c0 2 3.6 3 8 3s8-1 8-3V7M4 12c0 2 3.6 3 8 3s8-1 8-3" />
  ),
}

function NavIcon({ id, className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[id]}
    </svg>
  )
}

export default function Layout({ page, onNavigate, children }) {
  return (
    <div className="relative min-h-screen">
      <div className="starfield" aria-hidden="true" />

      {/* ---------- Top bar ---------- */}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-space-900/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button onClick={() => onNavigate('overview')} className="group flex items-center gap-2.5">
            <span className="relative grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-gold-soft via-gold to-violet shadow-lg shadow-gold/30">
              <StarIcon className="h-5 w-5 text-space-950 transition-transform duration-500 group-hover:rotate-90" />
            </span>
            <span className="text-left leading-tight">
              <span className="heading block text-lg">Pity Planner</span>
              <span className="block text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                HSR pull tracker
              </span>
            </span>
          </button>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 md:flex">
            {PAGES.map((p) => (
              <button
                key={p.id}
                onClick={() => onNavigate(p.id)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  page === p.id
                    ? 'bg-gradient-to-b from-gold-soft to-gold text-space-950 shadow shadow-gold/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <NavIcon id={p.id} className="h-4 w-4" />
                {p.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ---------- Page content ---------- */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-32 sm:px-6 sm:pt-10 md:pb-16">
        {children}

        <footer className="mt-16 border-t border-white/5 pt-6 text-center text-xs text-slate-500">
          Fan-made tool, not affiliated with HoYoverse. Your data is saved only in this browser.
        </footer>
      </main>

      {/* Phone navigation, stuck to the bottom of the screen */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-space-900/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {PAGES.map((p) => (
            <button
              key={p.id}
              onClick={() => onNavigate(p.id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                page === p.id ? 'text-gold' : 'text-slate-400'
              }`}
            >
              <NavIcon id={p.id} className="h-5 w-5" />
              {p.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
