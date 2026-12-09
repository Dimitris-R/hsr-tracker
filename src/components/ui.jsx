// ---------------------------------------------------------------
// Small building blocks reused on every page.
// ---------------------------------------------------------------

// A number box with − and + buttons on each side.
export function NumberField({ label, value, onChange, step = 1, min = 0, max, suffix, id }) {
  const set = (v) => {
    let n = Math.floor(Number(v) || 0)
    if (n < min) n = min
    if (max !== undefined && n > max) n = max
    onChange(n)
  }
  return (
    <div>
      {label && (
        <label className="label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          className="btn-ghost btn w-11 shrink-0 px-0 text-lg"
          onClick={() => set(value - step)}
          aria-label={`Decrease ${label ?? ''}`}
        >
          −
        </button>
        <div className="relative flex-1">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            className="input text-center font-display text-lg font-semibold tabular-nums"
            value={value}
            min={min}
            max={max}
            onChange={(e) => set(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
          {suffix && (
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-500">
              {suffix}
            </span>
          )}
        </div>
        <button
          type="button"
          className="btn-ghost btn w-11 shrink-0 px-0 text-lg"
          onClick={() => set(value + step)}
          aria-label={`Increase ${label ?? ''}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

// On / off switch.
export function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-3.5 transition hover:border-white/10">
      <span>
        <span className="block text-sm font-medium text-slate-100">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-400">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${
          checked ? 'bg-gold' : 'bg-space-600'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </label>
  )
}

const BAR_COLORS = {
  gold: 'from-gold-soft to-gold',
  violet: 'from-[#c9c0ff] to-violet',
  cyan: 'from-[#b8efff] to-cyan',
  mint: 'from-[#c8ffe9] to-mint',
  rose: 'from-[#ffc2d0] to-rose',
}

// A horizontal bar showing progress from 0 to max.
// `marker` draws a small tick, e.g. where soft pity starts.
export function ProgressBar({ value, max, color = 'gold', marker, height = 'h-2.5' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div className={`relative w-full overflow-hidden rounded-full bg-space-950/80 ring-1 ring-white/5 ${height}`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${BAR_COLORS[color]} transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
      {marker !== undefined && (
        <div
          className="absolute top-0 h-full w-0.5 bg-white/60"
          style={{ left: `${(marker / max) * 100}%` }}
          title="Soft pity starts here"
        />
      )}
    </div>
  )
}

// Big number with a small label above it.
export function Stat({ label, value, sub, accent = 'text-white' }) {
  return (
    <div>
      <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{label}</div>
      <div className={`mt-1 font-display text-3xl font-bold tabular-nums ${accent}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  )
}

// Title row at the top of each page.
export function PageHeader({ eyebrow, title, children }) {
  return (
    <header className="mb-6 sm:mb-8">
      <div className="text-xs font-semibold tracking-[0.25em] text-gold/80 uppercase">{eyebrow}</div>
      <h1 className="heading mt-1 text-3xl sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-slate-400">{children}</p>}
    </header>
  )
}

// Four-point star icon used as decoration.
export function StarIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" />
    </svg>
  )
}

// Simple pass icon (a ticket shape) in a given colour.
export function PassIcon({ className = 'h-5 w-5', color = 'currentColor' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke={color} strokeWidth="1.8" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6Z" />
      <path d="M12 9.5 12.8 11.2 14.5 12 12.8 12.8 12 14.5 11.2 12.8 9.5 12 11.2 11.2Z" fill={color} stroke="none" />
    </svg>
  )
}

// Jade gem icon.
export function JadeIcon({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="jadeGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9f6ff" />
          <stop offset="1" stopColor="#7c8cff" />
        </linearGradient>
      </defs>
      <path d="M12 2 20 8 17 20H7L4 8Z" fill="url(#jadeGrad)" />
      <path d="M12 2 12 20M4 8h16M7 20l5-12 5 12" stroke="#ffffff" strokeOpacity=".45" strokeWidth=".8" fill="none" />
    </svg>
  )
}
