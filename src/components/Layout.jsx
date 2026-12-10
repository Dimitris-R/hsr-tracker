import { PAGES } from '../navigation'
import { JadeLogo } from './ui'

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
  card: (
    <path d="M4 5h16v14H4Z M12 8.5l1.1 2.4 2.4 1.1-2.4 1.1L12 15.5l-1.1-2.4L8.5 12l2.4-1.1Z" />
  ),
  import: (
    <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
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
            <JadeLogo className="h-10 w-10 drop-shadow-[0_0_12px_rgba(143,211,255,0.45)] transition-transform duration-500 group-hover:rotate-12" />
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
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  page === p.id
                    ? 'bg-gradient-to-r from-jade via-[#c7b8ff] to-blossom text-space-950 shadow shadow-blossom/30'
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
        <div className="mx-auto grid max-w-lg grid-cols-7">
          {PAGES.map((p) => (
            <button
              key={p.id}
              onClick={() => onNavigate(p.id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition ${
                page === p.id ? 'text-jade' : 'text-slate-400'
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
