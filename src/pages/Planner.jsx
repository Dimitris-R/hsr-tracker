import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import {
  BANNERS,
  BATTLE_PASS_JADE,
  DEFAULT_INCOME,
  BATTLE_PASS_PASSES,
  DAILY_TRAINING_JADE,
  JADE_PER_PULL,
  SUPPLY_PASS_JADE,
} from '../lib/rules'
import { daysUntil, limitedPulls, projectIncome, pullOdds, worstCasePulls } from '../lib/planner'
import { JadeIcon, NumberField, PageHeader, PassIcon, ProgressBar, StarIcon, Toggle } from '../components/ui'
import { BANNERS_CHECKED_ON, plannableBanners } from '../data/banners'

// Today's date as "YYYY-MM-DD", plus some days.
function isoDate(addDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + addDays)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export default function Planner() {
  const { data, actions } = useStore()
  const sorted = [...data.plans].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <>
      <PageHeader eyebrow="Plan ahead" title="Banner Planner">
        Add a banner you want, pick when it arrives, and see if you will have enough Warps by then. It uses
        your Stash, your pity, and the income settings below.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <AddPlan onAdd={actions.addPlan} />
          {sorted.length === 0 ? (
            <div className="panel text-center">
              <StarIcon className="mx-auto mb-3 h-8 w-8 text-jade/60" />
              <p className="text-slate-300">No plans yet.</p>
              <p className="text-sm text-slate-500">Add the next character or Light Cone you are saving for.</p>
            </div>
          ) : (
            sorted.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                data={data}
                onUpdate={(patch) => actions.updatePlan(plan.id, patch)}
                onRemove={() => actions.removePlan(plan.id)}
              />
            ))
          )}
          {sorted.length > 1 && (
            <p className="text-xs text-slate-500">
              Each plan is worked out on its own, as if you saved everything for it. If you pull for an earlier
              plan, the later ones will have fewer Warps.
            </p>
          )}
        </div>

        <IncomeSettings income={data.income} onChange={actions.setIncome} />
      </div>
    </>
  )
}

function AddPlan({ onAdd }) {
  const [name, setName] = useState('')
  const [banner, setBanner] = useState('character')
  const [date, setDate] = useState(isoDate(21))
  const [copies, setCopies] = useState(1)
  const [picked, setPicked] = useState(null)
  const b = BANNERS[banner]
  const upcoming = useMemo(() => plannableBanners(), [])

  const pick = (item) => {
    setPicked(item)
    setName(item.name)
    if (item.banner !== banner) setCopies(1)
    setBanner(item.banner)
    // Plan for the last day you can pull, but never a day in the past.
    setDate(item.end < isoDate(0) ? isoDate(0) : item.end)
  }

  const submit = (e) => {
    e.preventDefault()
    onAdd({ name: name.trim() || `Next ${b.short}`, banner, date, copies })
    setName('')
    setPicked(null)
  }

  return (
    <form onSubmit={submit} className="panel panel-glow">
      <h2 className="heading mb-4 text-xl">Add a plan</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {upcoming.length > 0 && (
          <UpcomingPicker items={upcoming} picked={picked} onPick={pick} />
        )}
        <div className="sm:col-span-2">
          <label className="label" htmlFor="plan-name">
            What do you want?
          </label>
          <input
            id="plan-name"
            className="input"
            placeholder="Pick one above, or type any name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setPicked(null)
            }}
          />
          {picked?.status === 'revealed' && (
            <p className="mt-1.5 text-xs text-glow/90">
              The end date is an estimate until the official banner announcement. You can change it below.
            </p>
          )}
          {picked?.note && <p className="mt-1 text-xs text-slate-400">{picked.note}</p>}
        </div>
        <div>
          <div className="label">Banner</div>
          <div className="grid grid-cols-2 gap-2">
            {['character', 'lightcone'].map((id) => (
              <button
                type="button"
                key={id}
                onClick={() => {
                  setBanner(id)
                  setCopies(1)
                }}
                className={`btn ${
                  banner === id ? 'bg-jade/15 text-jade ring-1 ring-jade/50' : 'btn-ghost'
                }`}
              >
                {BANNERS[id].short}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="plan-date">
            Banner ends / pull by
          </label>
          <input
            id="plan-date"
            type="date"
            className="input"
            value={date}
            min={isoDate(0)}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div className="sm:col-span-2">
          <div className="label">How many copies?</div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: b.maxCopies }, (_, i) => i + 1).map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setCopies(n)}
                className={`btn min-w-12 px-3 ${
                  copies === n ? 'bg-blossom/20 text-blossom ring-1 ring-blossom/50' : 'btn-ghost'
                }`}
              >
                {b.copyLabel(n)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <button className="btn-jade btn mt-5 w-full sm:w-auto">Add plan</button>
    </form>
  )
}

const fmtDay = (iso) =>
  new Date(iso + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

// List of current and upcoming banners from src/data/banners.js.
function UpcomingPicker({ items, picked, onPick }) {
  const groups = [
    { key: 'announced', title: 'Announced banners', items: items.filter((i) => i.status === 'announced') },
    {
      key: 'revealed',
      title: 'Revealed, banner dates not official yet',
      items: items.filter((i) => i.status !== 'announced'),
    },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="sm:col-span-2">
      <div className="label">Pick a current or upcoming banner</div>
      <div className="space-y-3">
        {groups.map((g) => (
          <div key={g.key}>
            <div className="mb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{g.title}</div>
            <div className="flex flex-wrap gap-2">
              {g.items.map((item) => {
                const active = picked === item
                return (
                  <button
                    type="button"
                    key={`${item.version}-${item.banner}-${item.name}`}
                    onClick={() => onPick(item)}
                    title={item.note || undefined}
                    className={`rounded-xl px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'bg-jade/15 text-jade ring-1 ring-jade/50'
                        : 'bg-white/[0.04] text-slate-200 ring-1 ring-white/10 hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="block font-semibold">{item.name}</span>
                    <span className="block text-[11px] text-slate-400">
                      {item.banner === 'lightcone' ? 'Light Cone' : 'Character'} · {item.version}
                      {item.phase === 'both' ? '' : ` phase ${item.phase}`}
                      {item.rerun && <span className="text-blossom"> · rerun</span>} · until {fmtDay(item.end)}
                      {item.status !== 'announced' && '?'}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        List checked against official announcements on {fmtDay(BANNERS_CHECKED_ON)}
        {', ' + BANNERS_CHECKED_ON.slice(0, 4)}.
      </p>
    </div>
  )
}

function PlanCard({ plan, data, onUpdate, onRemove }) {
  const b = BANNERS[plan.banner]
  const pity = data.pity[plan.banner]
  const days = daysUntil(plan.date)
  const earned = projectIncome(data.income, days)

  const nowPulls = limitedPulls(data.resources)
  const futurePulls = limitedPulls({
    jade: data.resources.jade + earned.jade,
    special: data.resources.special + earned.specialPasses,
  })
  const worst = worstCasePulls(plan.banner, pity, plan.copies)

  // The odds only depend on the banner, your pity and how many copies
  // you want, so they're only worked out again when one of those changes.
  // Changing your jade or the date just looks up the answer.
  const odds = useMemo(
    () => pullOdds(plan.banner, { pity5: pity.pity5, guaranteed: pity.guaranteed }, plan.copies),
    [plan.banner, pity.pity5, pity.guaranteed, plan.copies],
  )
  const sim = { chance: odds.chanceWithin(futurePulls), averagePulls: odds.averagePulls }

  const chancePct = Math.round(sim.chance * 100)
  const verdict =
    futurePulls >= worst
      ? { text: 'Guaranteed', cls: 'text-mint', bar: 'mint', note: 'Enough Warps even with the worst luck.' }
      : sim.chance >= 0.75
        ? { text: 'Likely', cls: 'text-jade', bar: 'jade', note: 'Good odds, but not 100% safe.' }
        : sim.chance >= 0.4
          ? { text: 'Coin flip', cls: 'text-blossom', bar: 'blossom', note: 'Could go either way.' }
          : { text: 'Unlikely', cls: 'text-rose', bar: 'rose', note: 'You will probably need more Warps.' }

  const short = Math.max(0, worst - futurePulls)

  return (
    <article className="panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            {b.short} · {b.copyLabel(plan.copies)} ·{' '}
            {new Date(plan.date + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
          <h3 className="heading truncate text-2xl">{plan.name}</h3>
          <div className="text-sm text-slate-400">
            {days === 0 ? 'Today' : `${days} day${days === 1 ? '' : 's'} away`}
          </div>
        </div>
        <div className="text-right">
          <div className={`font-display text-3xl font-bold ${verdict.cls}`}>{chancePct}%</div>
          <div className={`text-xs font-semibold tracking-wider uppercase ${verdict.cls}`}>{verdict.text}</div>
        </div>
      </div>

      <div className="mt-4">
        <ProgressBar value={futurePulls} max={Math.max(worst, futurePulls)} color={verdict.bar} height="h-3" />
        <p className="mt-2 text-sm text-slate-400">{verdict.note}</p>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Mini label="Warps now" value={nowPulls} />
        <Mini label="Earned by then" value={`+${futurePulls - nowPulls}`} />
        <Mini label="Warps by then" value={futurePulls} highlight />
        <Mini label="100% safe at" value={worst} />
      </dl>

      <div className="mt-4 rounded-xl bg-space-950/40 p-3 text-xs leading-relaxed text-slate-400">
        Average luck needs about <span className="font-semibold text-slate-200">{sim.averagePulls}</span> Warps.
        {short > 0 && (
          <>
            {' '}
            To be fully safe you need <span className="font-semibold text-rose">{short}</span> more (
            {(short * JADE_PER_PULL).toLocaleString()} jade).
          </>
        )}{' '}
        Starting from pity {pity.pity5}
        {b.featuredChance && (pity.guaranteed ? ', guaranteed.' : `, on ${b.featuredLabel}.`)}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="text-xs text-slate-400" htmlFor={`date-${plan.id}`}>
          Move date
        </label>
        <input
          id={`date-${plan.id}`}
          type="date"
          className="input w-auto py-1.5 text-sm"
          value={plan.date}
          onChange={(e) => e.target.value && onUpdate({ date: e.target.value })}
        />
        <button className="btn-danger btn ml-auto py-1.5" onClick={onRemove}>
          Remove
        </button>
      </div>
    </article>
  )
}

function Mini({ label, value, highlight }) {
  return (
    <div className={`rounded-xl p-3 ${highlight ? 'bg-jade/10 ring-1 ring-jade/30' : 'bg-white/[0.03]'}`}>
      <dt className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{label}</dt>
      <dd className={`font-display text-xl font-bold tabular-nums ${highlight ? 'text-jade' : 'text-slate-100'}`}>
        {value}
      </dd>
    </div>
  )
}

function IncomeSettings({ income, onChange }) {
  // Estimated jade per 30 days with the current settings, shown as a summary.
  const month = projectIncome(income, 30)
  const monthPulls = Math.floor(month.jade / JADE_PER_PULL) + month.specialPasses

  return (
    <aside className="panel h-fit lg:sticky lg:top-24">
      <h2 className="heading text-xl">Income settings</h2>
      <p className="mt-1 mb-4 text-sm text-slate-400">
        Free-to-play estimates, cross-checked against several patch breakdowns (Dec 2026). Change them to match
        how you play.
      </p>

      <div className="mb-5 rounded-xl bg-gradient-to-br from-blossom/15 to-transparent p-4 ring-1 ring-blossom/20">
        <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">About per month</div>
        <div className="font-display text-3xl font-bold text-blossom">~{monthPulls} Warps</div>
        <div className="flex flex-wrap items-center gap-x-1 text-xs text-slate-400">
          <JadeIcon className="h-4 w-4" />
          {month.jade.toLocaleString()} jade +
          <PassIcon className="h-4 w-4" kind="special" />
          {month.specialPasses} Special Passes
        </div>
      </div>

      <div className="space-y-3">
        <Toggle
          label="Daily Training"
          hint={`${DAILY_TRAINING_JADE} jade every day`}
          checked={income.dailyTraining}
          onChange={(v) => onChange({ dailyTraining: v })}
        />
        <Toggle
          label="Express Supply Pass"
          hint={`+${SUPPLY_PASS_JADE} jade every day (paid)`}
          checked={income.supplyPass}
          onChange={(v) => onChange({ supplyPass: v })}
        />
        <Toggle
          label="Nameless Honor (paid tier)"
          hint={`About +${BATTLE_PASS_JADE} jade and ${BATTLE_PASS_PASSES} passes per patch`}
          checked={income.battlePass}
          onChange={(v) => onChange({ battlePass: v })}
        />
        <NumberField
          label="Weekly Universe jade"
          value={income.weeklyUniverse}
          step={25}
          onChange={(v) => onChange({ weeklyUniverse: v })}
        />
        <NumberField
          label="Endgame + maintenance jade per patch"
          value={income.patchJade}
          step={100}
          onChange={(v) => onChange({ patchJade: v })}
        />
        <NumberField
          label="Events & exploration jade per patch"
          value={income.patchEventJade}
          step={100}
          onChange={(v) => onChange({ patchEventJade: v })}
        />
        <NumberField
          label="Special Passes from events per patch"
          value={income.patchEventPasses}
          onChange={(v) => onChange({ patchEventPasses: v })}
        />
        <NumberField
          label="Special Passes from shop per month"
          value={income.monthlySpecialPasses}
          onChange={(v) => onChange({ monthlySpecialPasses: v })}
        />
        <NumberField
          label="Patch length"
          value={income.patchLengthDays}
          min={1}
          suffix="days"
          onChange={(v) => onChange({ patchLengthDays: v })}
        />
        <button
          type="button"
          className="btn-ghost btn w-full"
          onClick={() => onChange({ ...DEFAULT_INCOME, supplyPass: income.supplyPass, battlePass: income.battlePass })}
        >
          Reset numbers to recommended
        </button>
      </div>
    </aside>
  )
}
