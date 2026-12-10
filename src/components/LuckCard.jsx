import { BANNERS } from '../lib/rules'
import { RECENT_BANNERS, daysBetween, formatDay, luckLabel } from '../lib/luckCard'
import { JadeLogo, StarIcon } from './ui'

// Look of each banner block on the card.
const BANNER_LOOK = {
  character: {
    title: 'Limited Character',
    text: 'text-jade',
    number: 'from-jade-soft via-jade to-[#c7b8ff]',
    glow: 'from-jade/20',
    border: 'border-jade/25',
  },
  lightcone: {
    title: 'Limited Light Cone',
    text: 'text-blossom',
    number: 'from-[#ffe3f3] via-blossom to-[#c7b8ff]',
    glow: 'from-blossom/20',
    border: 'border-blossom/25',
  },
  standard: {
    title: 'Standard',
    text: 'text-glow',
    number: 'from-[#fff6dc] via-glow to-[#ffc98a]',
    glow: 'from-glow/15',
    border: 'border-glow/25',
  },
}

// Colour of each 5★ tile, by how it went.
const RESULT_LOOK = {
  won: { tile: 'border-mint/40 bg-mint/10', bar: 'bg-mint', text: 'Won the 50/50' },
  lost: { tile: 'border-rose/40 bg-rose/10', bar: 'bg-rose', text: 'Lost the 50/50' },
  guaranteed: { tile: 'border-jade/40 bg-jade/10', bar: 'bg-jade', text: 'Guaranteed' },
  standard: { tile: 'border-glow/40 bg-glow/10', bar: 'bg-glow', text: 'Standard' },
}

const TONE = {
  mint: 'border-mint/40 bg-mint/10 text-mint',
  jade: 'border-jade/40 bg-jade/10 text-jade',
  rose: 'border-rose/40 bg-rose/10 text-rose',
}

const fmt = (n) => (n === null ? '–' : n.toFixed(1))

// The card itself. `stats` comes from cardStats() in lib/luckCard.js.
export default function LuckCard({ stats }) {
  return (
    <article className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-space-700/90 via-space-800/90 to-space-950/95 p-5 shadow-2xl shadow-black/50 sm:p-8">
      <CardSky />

      {/* ---------- Header ---------- */}
      <header className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <JadeLogo className="h-12 w-12 drop-shadow-[0_0_14px_rgba(143,211,255,0.5)]" />
          <div>
            <div className="text-[11px] font-semibold tracking-[0.3em] text-jade/80 uppercase">My Pull Luck</div>
            <h2 className="heading text-2xl sm:text-3xl">{stats.name || 'Trailblazer'}</h2>
          </div>
        </div>
        <div className="flex gap-6 text-right">
          <HeaderStat label="5★ pulled" value={stats.totalFive} />
          <HeaderStat label="Warps counted" value={stats.totalPulls.toLocaleString()} />
        </div>
      </header>

      <DataDates stats={stats} />

      <div className="relative my-5 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      {/* ---------- One block per banner ---------- */}
      <div className="relative grid gap-4 lg:grid-cols-3">
        {Object.values(stats.banners).map((b) => (
          <BannerBlock key={b.id} b={b} />
        ))}
      </div>

      {/* ---------- Legend and footer ---------- */}
      <footer className="relative mt-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {['won', 'lost', 'guaranteed', 'standard'].map((r) => (
            <span key={r} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${RESULT_LOOK[r].bar}`} />
              {RESULT_LOOK[r].text}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm ring-2 ring-white/70" />
            Recent
          </span>
        </div>
        <span className="flex items-center gap-1.5">
          <StarIcon className="h-3 w-3 text-glow" />
          Pity Planner{stats.created ? ` · card made ${formatDay(stats.created)}` : ''}
        </span>
      </footer>
    </article>
  )
}

function HeaderStat({ label, value }) {
  return (
    <div>
      <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{label}</div>
      <div className="font-display text-2xl font-bold text-white tabular-nums">{value}</div>
    </div>
  )
}

function BannerBlock({ b }) {
  const look = BANNER_LOOK[b.id]
  const rules = BANNERS[b.id]
  const verdict = luckLabel(b.luck)
  const recentSet = new Set(b.recent.pulls ?? [])

  return (
    <section className={`relative flex flex-col overflow-hidden rounded-2xl border ${look.border} bg-space-950/50 p-4 sm:p-5`}>
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${look.glow} to-transparent`} />

      <div className="relative flex items-center justify-between gap-2">
        <h3 className={`font-display text-sm font-semibold tracking-wider uppercase ${look.text}`}>{look.title}</h3>
        {verdict && <span className={`chip shrink-0 whitespace-nowrap ${TONE[verdict.tone]}`}>{verdict.text}</span>}
      </div>

      {/* Big average */}
      <div className="relative mt-3">
        <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">Average pity</div>
        <div className="flex items-end gap-2">
          <span className={`bg-gradient-to-br ${look.number} bg-clip-text font-display text-6xl leading-none font-bold text-transparent tabular-nums`}>
            {fmt(b.avg)}
          </span>
          <span className="pb-1.5 text-xs text-slate-400">
            Warps per 5★
            <br />
            expected ~{Math.round(b.expected)}
          </span>
        </div>
      </div>

      {/* Small facts */}
      <dl className="relative mt-4 grid grid-cols-3 gap-2 text-center">
        <Fact label="5★" value={b.count} />
        <Fact label="Warps" value={b.totalPulls.toLocaleString()} />
        {rules.featuredChance ? (
          <Fact label={`${rules.featuredLabel} won`} value={b.flips ? `${b.wins}/${b.flips}` : '–'} />
        ) : (
          <Fact label="Best" value={b.best ?? '–'} />
        )}
      </dl>

      {/* Last 3 banners */}
      <Recent b={b} look={look} />

      {/* Every 5★, oldest to newest */}
      <div className="relative mt-4">
        <div className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Every 5★ · oldest → newest
        </div>
        {b.pulls[0]?.date && (
          <div className="-mt-1 mb-2 text-[11px] text-slate-500">
            {formatDay(b.pulls[0].date, MONTH_YEAR)} – {formatDay(b.pulls[b.pulls.length - 1].date, MONTH_YEAR)}
          </div>
        )}
        {b.count === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">
            No 5★ logged on this banner yet.
          </div>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {b.pulls.map((p, i) => {
              const r = RESULT_LOOK[p.result] ?? RESULT_LOOK.standard
              const recent = recentSet.has(p)
              return (
                <li
                  key={i}
                  title={`${p.name} · pity ${p.pity} · ${r.text}${p.date ? ` · ${formatDay(p.date)}` : ''}`}
                  className={`relative flex w-11 flex-col items-center overflow-hidden rounded-lg border pt-1 ${r.tile} ${recent ? 'ring-2 ring-white/70' : ''}`}
                >
                  <span className="font-display text-base leading-tight font-bold text-white tabular-nums">{p.pity}</span>
                  <span className="sr-only">{`${p.name}, ${r.text}`}</span>
                  <span className="mt-1 h-1 w-full bg-space-950/70">
                    <span className={`block h-full ${r.bar}`} style={{ width: `${(p.pity / rules.hardPity) * 100}%` }} />
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

function Fact({ label, value }) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.03] px-2 py-2">
      <dd className="font-display text-lg font-bold text-white tabular-nums">{value}</dd>
      <dt className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{label}</dt>
    </div>
  )
}

// "Last 3 banners" average, shown as its own stat under the overall one.
function Recent({ b, look }) {
  const r = b.recent
  const title = b.id === 'standard' ? `Last ${RECENT_BANNERS} 5★` : `Last ${RECENT_BANNERS} banners`

  if (r.kind === 'missing') {
    return (
      <div className="relative mt-3 rounded-xl border border-dashed border-white/10 px-3 py-2.5 text-xs text-slate-500">
        <span className="font-semibold text-slate-400">{title}:</span> needs {RECENT_BANNERS}{' '}
        {b.id === 'standard' ? '5★' : 'banners with a 5★'} of history (have {r.have}).
      </div>
    )
  }

  const diff = r.avg - b.avg
  const trend =
    Math.abs(diff) < 0.5
      ? { text: 'same as overall', cls: 'text-slate-400' }
      : diff < 0
        ? { text: `▼ ${Math.abs(diff).toFixed(1)} luckier lately`, cls: 'text-mint' }
        : { text: `▲ ${diff.toFixed(1)} unluckier lately`, cls: 'text-rose' }

  return (
    <div className="relative mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{title}</div>
          <div className={`text-xs ${trend.cls}`}>{trend.text}</div>
        </div>
        <div className="text-right">
          <span className={`font-display text-3xl font-bold tabular-nums ${look.text}`}>{fmt(r.avg)}</span>
          <div className="text-[10px] text-slate-500">avg pity</div>
        </div>
      </div>
      {/* Each banner (or 5★) with the date it was pulled, newest first */}
      {r.runs && (
        <ul className="mt-2 space-y-1 border-t border-white/5 pt-2">
          {[...r.runs].reverse().map((x, i) => (
            <li key={i} className="flex items-baseline justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-300" title={x.label}>
                {x.label}
                {x.count > 1 && <span className="text-slate-500"> ×{x.count}</span>}
              </span>
              <span className="shrink-0 text-slate-400 tabular-nums">{runDates(x)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const MONTH_YEAR = { month: 'short', year: 'numeric' }

// "Feb 1, 2026", or "Mar 1 – Mar 8, 2026" when there were two 5★ on it.
function runDates({ from, to }) {
  if (!from) return 'date unknown'
  if (!to || to === from) return formatDay(from)
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  return `${formatDay(from, sameYear ? { month: 'short', day: 'numeric' } : undefined)} – ${formatDay(to)}`
}

// When the pulls on the card happened, and how fresh the import is.
// Warns viewers when the last import is old, so they know newer
// pulls are missing.
function DataDates({ stats }) {
  if (!stats.firstDate && !stats.imported) return null
  const today = new Date().toISOString().slice(0, 10)
  const age = stats.imported ? daysBetween(stats.imported, today) : null
  const stale = age !== null && age > 30

  return (
    <div className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
      {stats.firstDate && (
        <span>
          5★ pulled <b className="font-semibold text-slate-200">{formatDay(stats.firstDate)}</b> to{' '}
          <b className="font-semibold text-slate-200">{formatDay(stats.lastDate)}</b>
        </span>
      )}
      {stats.imported && (
        <span className={`chip ${stale ? 'border-glow/40 bg-glow/10 text-glow' : 'border-jade/30 bg-jade/10 text-jade'}`}>
          {stale ? '⚠ ' : ''}Last imported {formatDay(stats.imported)}
          {stale ? ` · ${ageText(age)} ago, newer pulls not shown` : ''}
        </span>
      )}
    </div>
  )
}

function ageText(days) {
  if (days >= 60) return `${Math.floor(days / 30)} months`
  if (days >= 14) return `${Math.floor(days / 7)} weeks`
  return `${days} days`
}

// Stars and an orbit ring drawn behind the card.
function CardSky() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="card-sky-a" cx="15%" cy="0%" r="60%">
          <stop offset="0" stopColor="#8fd3ff" stopOpacity=".22" />
          <stop offset="1" stopColor="#8fd3ff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="card-sky-b" cx="100%" cy="100%" r="55%">
          <stop offset="0" stopColor="#ff9fd6" stopOpacity=".16" />
          <stop offset="1" stopColor="#ff9fd6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#card-sky-a)" />
      <rect width="100%" height="100%" fill="url(#card-sky-b)" />
      <ellipse cx="88%" cy="6%" rx="22%" ry="12%" fill="none" stroke="#ffe49a" strokeOpacity=".18" strokeDasharray="2 6" />
      <ellipse cx="88%" cy="6%" rx="32%" ry="18%" fill="none" stroke="#8fd3ff" strokeOpacity=".12" />
      {STARS.map(([x, y, r, c], i) => (
        <circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} fill={c} opacity=".8" />
      ))}
    </svg>
  )
}

const STARS = [
  [6, 12, 1, '#fff'], [18, 64, 0.8, '#cfe9ff'], [32, 8, 1.2, '#ffe49a'], [47, 40, 0.7, '#fff'],
  [58, 92, 1, '#ff9fd6'], [71, 22, 0.8, '#fff'], [83, 70, 1.3, '#cfe9ff'], [94, 34, 0.9, '#fff'],
  [12, 88, 1.1, '#fff'], [40, 76, 0.8, '#ffe49a'], [66, 54, 0.6, '#fff'], [97, 90, 1, '#cfe9ff'],
]
