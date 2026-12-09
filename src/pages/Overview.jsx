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
          <div className="text-xs font-semibold tracking-[0.3em] text-gold/80 uppercase">Trailblazer status</div>
          <h1 className="heading mt-2 text-4xl sm:text-5xl">
            You have <span className="bg-gradient-to-r from-gold-soft to-gold bg-clip-text text-transparent">{limited}</span>{' '}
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
            <button className="btn-gold btn" onClick={() => onNavigate(isNew ? 'stash' : 'planner')}>
              {isNew ? 'Enter your stash' : 'Open planner'}
            </button>
            <button className="btn-ghost btn" onClick={() => onNavigate('pity')}>
              Log Warps
            </button>
          </div>
        </div>
      </section>

      {/* ---------- Resources row ---------- */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <ResourceTile icon={<JadeIcon className="h-6 w-6" />} label="Stellar Jade" value={r.jade.toLocaleString()} />
        <ResourceTile
          icon={<PassIcon className="h-6 w-6" color="var(--color-gold)" />}
          label="Special Passes"
          value={r.special}
        />
        <ResourceTile
          icon={<PassIcon className="h-6 w-6" color="var(--color-cyan)" />}
          label="Star Rail Passes"
          value={r.standard}
        />
        <ResourceTile icon={<StarIcon className="h-5 w-5 text-cyan" />} label="Standard Warps" value={standard} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* ---------- Pity summary ---------- */}
        <section className="panel lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="heading text-xl">Pity at a glance</h2>
            <button className="text-sm font-semibold text-gold hover:underline" onClick={() => onNavigate('pity')}>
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
                className="min-w-36 shrink-0 rounded-xl border border-gold/20 bg-gradient-to-b from-gold/10 to-transparent p-3"
              >
                <StarIcon className="mb-2 h-4 w-4 text-gold" />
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
        <div className="truncate text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{label}</div>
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
        About <span className="font-display text-lg font-bold text-gold">{future}</span> Warps by then.
      </div>
    </div>
  )
}

// Decorative planet with orbit rings, drawn in SVG (no game art).
function Orbit() {
  return (
    <svg
      className="pointer-events-none absolute -top-16 -right-24 h-[420px] w-[420px] opacity-70 sm:-right-10"
      viewBox="0 0 400 400"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="planet" cx="35%" cy="35%" r="70%">
          <stop offset="0" stopColor="#fff2c9" />
          <stop offset=".35" stopColor="#f5c96a" />
          <stop offset=".8" stopColor="#7b5cd6" />
          <stop offset="1" stopColor="#2a1f66" />
        </radialGradient>
        <linearGradient id="ring" x1="0" x2="1">
          <stop offset="0" stopColor="#9b8cff" stopOpacity="0" />
          <stop offset=".5" stopColor="#ffe7a8" stopOpacity=".8" />
          <stop offset="1" stopColor="#66d9ff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="rotate(-18 200 200)">
        <ellipse cx="200" cy="200" rx="185" ry="52" fill="none" stroke="url(#ring)" strokeWidth="1.2" />
        <ellipse cx="200" cy="200" rx="150" ry="40" fill="none" stroke="#9b8cff" strokeOpacity=".25" />
      </g>
      <circle cx="200" cy="200" r="62" fill="url(#planet)" />
      <circle cx="200" cy="200" r="62" fill="none" stroke="#fff" strokeOpacity=".15" />
      <g transform="rotate(-18 200 200)">
        <path d="M15 200 A185 52 0 0 0 385 200" fill="none" stroke="url(#ring)" strokeWidth="2" />
      </g>
      <circle cx="340" cy="120" r="4" fill="#66d9ff">
        <animate attributeName="opacity" values=".3;1;.3" dur="4s" repeatCount="indefinite" />
      </circle>
      <circle cx="70" cy="300" r="2.5" fill="#ffe7a8">
        <animate attributeName="opacity" values="1;.3;1" dur="5s" repeatCount="indefinite" />
      </circle>
    </svg>
  )
}
