import { useStore } from '../lib/store'
import { BANNERS } from '../lib/rules'
import { daysUntil, limitedPulls, projectIncome, standardPulls } from '../lib/planner'
import { JadeIcon, PassIcon, ProgressBar, StarIcon } from '../components/ui'

export default function Overview({ onNavigate }) {
  const { data } = useStore()
  const r = data.resources
  const limited = limitedPulls(r)
  const standard = standardPulls(r)

  // Find the next upcoming plan.
  const nextPlan = [...data.plans]
    .filter((p) => daysUntil(p.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0]

  const isNew = r.jade === 0 && r.special === 0 && r.standard === 0 && data.history.length === 0

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-space-700/80 via-space-800/70 to-space-900/80 p-6 shadow-2xl shadow-black/40 sm:p-10">
        <Orbit />
        <div className="relative max-w-xl">
          <div className="text-xs font-semibold tracking-[0.3em] text-jade/80 uppercase">Trailblazer status</div>
          <h1 className="heading mt-2 text-4xl sm:text-5xl">
            You have <span className="bg-gradient-to-r from-jade via-blossom to-glow bg-clip-text text-transparent">{limited}</span>{' '}
            limited Warps
          </h1>
          <p className="mt-3 text-slate-300">
            {limited >= 180
              ? 'That covers a full 50/50 loss and the guarantee. Feeling safe!'
              : limited >= 90
                ? 'Enough to reach hard pity once from zero.'
                : 'Keep saving. Every 160 jade gets you one step closer.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn-jade btn" onClick={() => onNavigate(isNew ? 'stash' : 'planner')}>
              {isNew ? 'Enter your stash' : 'Open planner'}
            </button>
            <button className="btn-ghost btn" onClick={() => onNavigate(isNew ? 'import' : 'pity')}>
              {isNew ? 'Import from game' : 'Log Warps'}
            </button>
          </div>
        </div>
      </section>

      {/* ---------- Resources row ---------- */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <ResourceTile icon={<JadeIcon className="h-6 w-6" />} label="Stellar Jade" value={r.jade.toLocaleString()} />
        <ResourceTile
          icon={<PassIcon className="h-6 w-6" color="var(--color-blossom)" />}
          label="Special Passes"
          value={r.special}
        />
        <ResourceTile
          icon={<PassIcon className="h-6 w-6" color="var(--color-jade)" />}
          label="Star Rail Passes"
          value={r.standard}
        />
        <ResourceTile icon={<StarIcon className="h-5 w-5 text-glow" />} label="Standard Warps" value={standard} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* ---------- Pity summary ---------- */}
        <section className="panel lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="heading text-xl">Pity at a glance</h2>
            <button className="text-sm font-semibold text-jade hover:underline" onClick={() => onNavigate('pity')}>
              Details →
            </button>
          </div>
          <div className="space-y-5">
            {Object.values(BANNERS).map((b) => {
              const p = data.pity[b.id]
              return (
                <div key={b.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-200">{b.short}</span>
                    <span className="flex items-center gap-2">
                      {b.featuredChance &&
                        (p.guaranteed ? (
                          <span className="chip border-mint/40 bg-mint/10 text-mint">Guaranteed</span>
                        ) : (
                          <span className="chip border-white/15 bg-white/5 text-slate-300">{b.featuredLabel}</span>
                        ))}
                      <span className="font-display font-semibold text-slate-100 tabular-nums">
                        {p.pity5}
                        <span className="text-slate-500">/{b.hardPity}</span>
                      </span>
                    </span>
                  </div>
                  <ProgressBar value={p.pity5} max={b.hardPity} color={b.accent} marker={b.softPity - 1} />
                </div>
              )
            })}
          </div>
        </section>

        {/* ---------- Next plan ---------- */}
        <section className="panel panel-glow flex flex-col">
          <h2 className="heading mb-3 text-xl">Next target</h2>
          {nextPlan ? (
            <NextPlan plan={nextPlan} data={data} />
          ) : (
            <p className="flex-1 text-sm text-slate-400">
              No plans yet. Add an upcoming banner to see if you can afford it.
            </p>
          )}
          <button className="btn-ghost btn mt-4" onClick={() => onNavigate('planner')}>
            {nextPlan ? 'See all plans' : 'Add a plan'}
          </button>
        </section>
      </div>

      {/* ---------- Recent 5★ ---------- */}
      {data.history.length > 0 && (
        <section className="panel mt-5">
          <h2 className="heading mb-3 text-xl">Recent 5★</h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {data.history.slice(0, 8).map((h) => (
              <div
                key={h.id}
                className="min-w-36 shrink-0 rounded-xl border border-jade/20 bg-gradient-to-b from-jade/10 to-transparent p-3"
              >
                <StarIcon className="mb-2 h-4 w-4 text-jade" />
                <div className="truncate font-semibold text-slate-100">{h.name}</div>
                <div className="text-xs text-slate-400">Warp {h.pity}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function ResourceTile({ icon, label, value }) {
  return (
    <div className="panel flex items-center gap-3 p-4 sm:p-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 ring-1 ring-white/10">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[10px] leading-tight font-semibold tracking-wider text-slate-400 uppercase sm:text-[11px]">{label}</div>
        <div className="font-display text-2xl font-bold text-white tabular-nums">{value}</div>
      </div>
    </div>
  )
}

function NextPlan({ plan, data }) {
  const days = daysUntil(plan.date)
  const earned = projectIncome(data.income, days)
  const future = limitedPulls({
    jade: data.resources.jade + earned.jade,
    special: data.resources.special + earned.specialPasses,
  })
  return (
    <div className="flex-1">
      <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
        {BANNERS[plan.banner].short} · in {days} days
      </div>
      <div className="heading mt-1 truncate text-2xl">{plan.name}</div>
      <div className="mt-3 text-sm text-slate-300">
        About <span className="font-display text-lg font-bold text-jade">{future}</span> Warps by then.
      </div>
    </div>
  )
}

// Decorative "arcade planet" drawn in SVG. It is an original drawing
// inspired by the playful, game-filled mood of Planarcadia, not game art.
function Orbit() {
  return (
    <svg
      className="pointer-events-none absolute -top-24 -right-24 h-[280px] w-[280px] opacity-35 sm:-top-10 sm:-right-6 sm:h-[430px] sm:w-[430px] sm:opacity-90"
      viewBox="0 0 400 400"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="planet" cx="34%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff6da" />
          <stop offset=".25" stopColor="#ffc6e6" />
          <stop offset=".6" stopColor="#9fb8ff" />
          <stop offset="1" stopColor="#2c3a9a" />
        </radialGradient>
        <linearGradient id="band" x1="0" x2="1">
          <stop offset="0" stopColor="#ff9fd6" stopOpacity="0" />
          <stop offset=".5" stopColor="#ffffff" stopOpacity=".55" />
          <stop offset="1" stopColor="#8fd3ff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset=".55" stopColor="#ff9fd6" stopOpacity=".35" />
          <stop offset="1" stopColor="#8fd3ff" stopOpacity="0" />
        </radialGradient>
        <clipPath id="planetClip">
          <circle cx="200" cy="200" r="70" />
        </clipPath>
      </defs>

      {/* soft glow behind the planet */}
      <circle cx="200" cy="200" r="120" fill="url(#halo)" />

      {/* back half of the light ring */}
      <g transform="rotate(-16 200 200)">
        <path d="M18 200 A182 48 0 0 1 382 200" fill="none" stroke="#ffe49a" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 14" />
        <path d="M45 200 A155 38 0 0 1 355 200" fill="none" stroke="#8fd3ff" strokeOpacity=".35" strokeWidth="1.2" />
      </g>

      {/* planet body with swirling bands */}
      <circle cx="200" cy="200" r="70" fill="url(#planet)" />
      <g clipPath="url(#planetClip)" fill="none" strokeLinecap="round">
        <path d="M120 180 C160 160 220 200 285 170" stroke="url(#band)" strokeWidth="9" />
        <path d="M120 215 C170 235 230 195 285 222" stroke="#ff9fd6" strokeOpacity=".35" strokeWidth="6" />
        <path d="M130 245 C175 258 225 240 280 252" stroke="#ffffff" strokeOpacity=".25" strokeWidth="4" />
        {/* checkered "game board" patch */}
        <g transform="translate(222 150) rotate(18)" fill="#ffffff" fillOpacity=".22">
          <rect x="0" y="0" width="8" height="8" />
          <rect x="16" y="0" width="8" height="8" />
          <rect x="8" y="8" width="8" height="8" />
          <rect x="24" y="8" width="8" height="8" />
          <rect x="0" y="16" width="8" height="8" />
          <rect x="16" y="16" width="8" height="8" />
        </g>
      </g>
      <circle cx="200" cy="200" r="70" fill="none" stroke="#ffffff" strokeOpacity=".3" />

      {/* front half of the light ring: dotted like arcade marquee lights */}
      <g transform="rotate(-16 200 200)">
        <path d="M18 200 A182 48 0 0 0 382 200" fill="none" stroke="#ffe49a" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 14">
          <animate attributeName="stroke-dashoffset" from="0" to="-28" dur="3s" repeatCount="indefinite" />
        </path>
        <path d="M45 200 A155 38 0 0 0 355 200" fill="none" stroke="#ff9fd6" strokeOpacity=".7" strokeWidth="1.5" />
      </g>

      {/* little dice moon */}
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -8; 0 0" dur="6s" repeatCount="indefinite" />
        <g transform="translate(318 96) rotate(14)">
        <rect x="-13" y="-13" width="26" height="26" rx="6" fill="#ffffff" fillOpacity=".92" />
        <circle cx="-5" cy="-5" r="2.6" fill="#ff8fcf" />
        <circle cx="0" cy="0" r="2.6" fill="#8fd3ff" />
        <circle cx="5" cy="5" r="2.6" fill="#ff8fcf" />
        </g>
      </g>

      {/* sparkles */}
      <path d="M86 300 89 309 98 312 89 315 86 324 83 315 74 312 83 309Z" fill="#ffe49a">
        <animate attributeName="opacity" values="1;.3;1" dur="4s" repeatCount="indefinite" />
      </path>
      <path d="M300 300 302 306 308 308 302 310 300 316 298 310 292 308 298 306Z" fill="#8fd3ff">
        <animate attributeName="opacity" values=".3;1;.3" dur="5s" repeatCount="indefinite" />
      </path>
      <circle cx="110" cy="92" r="3" fill="#ff9fd6">
        <animate attributeName="opacity" values=".4;1;.4" dur="3.5s" repeatCount="indefinite" />
      </circle>
    </svg>
  )
}
