import { useState } from 'react'
import { useStore } from '../lib/store'
import { BANNERS, FOUR_STAR_PITY, bannerLabel } from '../lib/rules'
import { NumberField, PageHeader, ProgressBar, StarIcon, Toggle } from '../components/ui'

const ACCENT_TEXT = { jade: 'text-jade', blossom: 'text-blossom', glow: 'text-glow' }
const ACCENT_RING = {
  jade: 'from-jade/25',
  blossom: 'from-blossom/25',
  glow: 'from-glow/20',
}

export default function Pity({ onNavigate }) {
  const { data, actions } = useStore()

  return (
    <>
      <PageHeader eyebrow="Warp counters" title="Pity Tracker">
        Pity is how many Warps you have done since your last 5★. It carries over between banners of the
        same type, so keep it updated after each Warp session.
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-jade/30 bg-gradient-to-r from-jade/10 via-blossom/10 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-semibold text-slate-100">Don't want to count by hand?</div>
          <div className="text-sm text-slate-400">Import your Warp history from the game and these fill in automatically.</div>
        </div>
        <button className="btn-jade btn shrink-0" onClick={() => onNavigate('import')}>
          Import from game
        </button>
      </div>

      <div className="mb-5 max-w-xl">
        <Toggle
          label="Take pulls out of my stash"
          hint="When you log Warps here, passes (then jade) are removed from your Stash automatically."
          checked={data.settings.spendOnPull}
          onChange={(v) => actions.setSettings({ spendOnPull: v })}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {Object.values(BANNERS).map((b) => (
          <BannerCard key={b.id} banner={b} pity={data.pity[b.id]} actions={actions} />
        ))}
      </div>

      <History history={data.history} onRemove={actions.removeHistory} />
    </>
  )
}

function BannerCard({ banner: b, pity, actions }) {
  const [logging, setLogging] = useState(false)
  const inSoftPity = pity.pity5 + 1 >= b.softPity
  const toHard = b.hardPity - pity.pity5

  return (
    <section className={`panel overflow-hidden`}>
      {/* coloured glow in the corner */}
      <div
        className={`pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-gradient-to-br ${ACCENT_RING[b.accent]} to-transparent blur-2xl`}
      />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className={`text-xs font-semibold tracking-wider uppercase ${ACCENT_TEXT[b.accent]}`}>
              {b.short}
            </div>
            <h2 className="heading text-lg leading-tight">{b.name}</h2>
          </div>
          <StatusChip banner={b} pity={pity} />
        </div>

        {/* Big counter */}
        <div className="mt-5 flex items-end gap-2">
          <span className={`font-display text-6xl leading-none font-bold tabular-nums ${ACCENT_TEXT[b.accent]}`}>
            {pity.pity5}
          </span>
          <span className="mb-1.5 font-display text-lg text-slate-500">/ {b.hardPity}</span>
        </div>
        <div className="mt-3">
          <ProgressBar value={pity.pity5} max={b.hardPity} color={b.accent} marker={b.softPity - 1} />
        </div>
        <p className="mt-2 text-xs text-slate-400">
          {inSoftPity ? (
            <span className="font-semibold text-mint">In soft pity! Your 5★ odds are rising fast. </span>
          ) : (
            <>Soft pity starts around Warp {b.softPity}. </>
          )}
          5★ guaranteed within <span className="font-semibold text-slate-200">{toHard}</span> more.
        </p>

        {/* 4★ pity */}
        <div className="mt-4 rounded-xl bg-space-950/40 p-3">
          <div className="mb-1.5 flex justify-between text-xs">
            <span className="text-slate-400">4★ pity</span>
            <span className="font-semibold text-blossom tabular-nums">
              {pity.pity4} / {FOUR_STAR_PITY}
            </span>
          </div>
          <ProgressBar value={pity.pity4} max={FOUR_STAR_PITY} color="blossom" height="h-1.5" />
        </div>

        {/* Standard banner selector */}
        {b.selectorAt && (
          <div className="mt-3 rounded-xl bg-space-950/40 p-3">
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-400">Free 5★ selector</span>
              <span className="font-semibold text-glow tabular-nums">
                {Math.min(pity.totalPulls, b.selectorAt)} / {b.selectorAt}
              </span>
            </div>
            <ProgressBar value={pity.totalPulls} max={b.selectorAt} color="glow" height="h-1.5" />
          </div>
        )}

        {/* Log pulls */}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="btn-ghost btn" onClick={() => actions.addPulls(b.id, 1)}>
            +1 Warp
          </button>
          <button className="btn-ghost btn" onClick={() => actions.addPulls(b.id, 10)}>
            +10 Warps
          </button>
        </div>
        <button className="btn-jade btn mt-2 w-full" onClick={() => setLogging((v) => !v)}>
          <StarIcon className="h-4 w-4" /> I got a 5★
        </button>

        {logging && (
          <LogFiveStar
            banner={b}
            pity={pity}
            onCancel={() => setLogging(false)}
            onSave={(entry) => {
              actions.logFiveStar(b.id, entry)
              setLogging(false)
            }}
          />
        )}

        {/* Manual edit */}
        <details className="group mt-4">
          <summary className="cursor-pointer text-xs font-semibold text-slate-400 select-none hover:text-slate-200">
            Edit numbers manually
          </summary>
          <div className="mt-3 space-y-3">
            <NumberField
              label="5★ pity"
              value={pity.pity5}
              max={b.hardPity - 1}
              onChange={(v) => actions.setPity(b.id, { pity5: v })}
            />
            <NumberField
              label="4★ pity"
              value={pity.pity4}
              max={FOUR_STAR_PITY - 1}
              onChange={(v) => actions.setPity(b.id, { pity4: v })}
            />
            {b.selectorAt && (
              <NumberField
                label="Total standard Warps"
                value={pity.totalPulls}
                step={10}
                onChange={(v) => actions.setPity(b.id, { totalPulls: v })}
              />
            )}
            {b.featuredChance && (
              <Toggle
                label="Next 5★ is guaranteed"
                hint={`Turn on if you lost your last ${b.featuredLabel}.`}
                checked={pity.guaranteed}
                onChange={(v) => actions.setPity(b.id, { guaranteed: v })}
              />
            )}
          </div>
        </details>
      </div>
    </section>
  )
}

function StatusChip({ banner, pity }) {
  if (!banner.featuredChance) {
    return <span className="chip border-glow/30 bg-glow/10 text-glow">No 50/50</span>
  }
  return pity.guaranteed ? (
    <span className="chip border-mint/40 bg-mint/10 text-mint">Guaranteed</span>
  ) : (
    <span className="chip border-white/15 bg-white/5 text-slate-300">{banner.featuredLabel}</span>
  )
}

function LogFiveStar({ banner, pity, onSave, onCancel }) {
  const [name, setName] = useState('')
  const [won, setWon] = useState(true)
  const asks5050 = banner.featuredChance && !pity.guaranteed

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-jade/30 bg-jade/5 p-3.5">
      <div>
        <label className="label" htmlFor={`name-${banner.id}`}>
          What did you get?
        </label>
        <input
          id={`name-${banner.id}`}
          className="input"
          placeholder={banner.id === 'lightcone' ? 'Light Cone name' : 'Character name'}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>
      {asks5050 && (
        <div>
          <div className="label">Was it the featured one?</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              className={`btn ${won ? 'bg-mint/20 text-mint ring-1 ring-mint/40' : 'btn-ghost'}`}
              onClick={() => setWon(true)}
            >
              Yes, won it
            </button>
            <button
              className={`btn ${!won ? 'bg-rose/20 text-rose ring-1 ring-rose/40' : 'btn-ghost'}`}
              onClick={() => setWon(false)}
            >
              No, lost it
            </button>
          </div>
        </div>
      )}
      {banner.featuredChance && pity.guaranteed && (
        <p className="text-xs text-mint">You were guaranteed, so this one is the featured 5★.</p>
      )}
      <p className="text-xs text-slate-400">This counts as Warp {pity.pity5 + 1} and resets your pity to 0.</p>
      <div className="flex gap-2">
        <button className="btn-jade btn flex-1" onClick={() => onSave({ name, wonFeatured: won })}>
          Save
        </button>
        <button className="btn-ghost btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  )
}

const RESULT_STYLE = {
  won: { text: 'Won', cls: 'border-mint/40 bg-mint/10 text-mint' },
  lost: { text: 'Lost', cls: 'border-rose/40 bg-rose/10 text-rose' },
  guaranteed: { text: 'Guaranteed', cls: 'border-jade/40 bg-jade/10 text-jade' },
  standard: { text: 'Standard', cls: 'border-glow/40 bg-glow/10 text-glow' },
  collab: { text: 'Collab', cls: 'border-blossom/40 bg-blossom/10 text-blossom' },
}

// Tabs for the 5★ history. "Other" holds Departure and Collab Warps
// from imports, and only shows up if you have any.
const HISTORY_TABS = [
  { id: 'character', label: 'Limited Character', match: (b) => b === 'character' },
  { id: 'lightcone', label: 'Limited Light Cone', match: (b) => b === 'lightcone' },
  { id: 'standard', label: 'Standard', match: (b) => b === 'standard' },
  { id: 'other', label: 'Other', match: (b) => !['character', 'lightcone', 'standard'].includes(b) },
]

function History({ history, onRemove }) {
  const [tab, setTab] = useState('character')
  const tabs = HISTORY_TABS.filter((t) => t.id !== 'other' || history.some((h) => t.match(h.banner)))
  const current = tabs.find((t) => t.id === tab) ?? tabs[0]
  const items = history.filter((h) => current.match(h.banner))

  // Small stats for the selected tab.
  const avgPity = items.length ? Math.round(items.reduce((sum, h) => sum + h.pity, 0) / items.length) : null
  const flips = items.filter((h) => h.result === 'won' || h.result === 'lost')
  const wins = flips.filter((h) => h.result === 'won').length

  return (
    <section className="panel mt-6">
      <h2 className="heading mb-1 text-xl">5★ History</h2>
      <p className="mb-4 text-sm text-slate-400">Pick a banner to see its 5★, newest first.</p>

      {/* Tab buttons (wrap onto two rows on small phones) */}
      <div role="tablist" className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const count = history.filter((h) => t.match(h.banner)).length
          const active = t.id === current.id
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-jade via-[#c7b8ff] to-blossom text-space-950 shadow shadow-blossom/30'
                  : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  active ? 'bg-space-950/20' : 'bg-white/10 text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {items.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-400">
          <span>
            Average pity <b className="font-display text-slate-100">{avgPity}</b>
          </span>
          {flips.length > 0 && (
            <span>
              {current.id === 'lightcone' ? '75/25' : '50/50'} won{' '}
              <b className="font-display text-slate-100">
                {wins} of {flips.length}
              </b>
            </span>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">
          No 5★ on this banner yet. May the Aeons smile on you.
        </div>
      ) : (
        <ul className="divide-y divide-white/5">
          {items.map((h) => {
            const style = RESULT_STYLE[h.result] ?? RESULT_STYLE.standard
            return (
              <li key={h.id} className="flex items-center gap-3 py-3">
                <StarIcon className="h-5 w-5 shrink-0 text-jade" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold text-slate-100">{h.name}</div>
                  <div className="text-xs text-slate-400">
                    {current.id === 'other' && `${bannerLabel(h.banner)} · `}Warp {h.pity} ·{' '}
                    {new Date(h.date).toLocaleDateString()}
                  </div>
                </div>
                <span className={`chip ${style.cls}`}>{style.text}</span>
                <button
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-rose"
                  onClick={() => onRemove(h.id)}
                  aria-label={`Remove ${h.name}`}
                  title="Remove"
                >
                  ✕
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
