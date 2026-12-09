import { useStore } from '../lib/store'
import { JADE_PER_PULL } from '../lib/rules'
import { limitedPulls } from '../lib/planner'
import { JadeIcon, NumberField, PageHeader, PassIcon, Stat } from '../components/ui'

// Handy buttons for common amounts you earn in game.
const QUICK_JADE = [
  { label: '+60', amount: 60, hint: 'Daily Training' },
  { label: '+90', amount: 90, hint: 'Supply Pass' },
  { label: '+160', amount: 160, hint: '1 pull' },
  { label: '+800', amount: 800, hint: 'Endgame clear' },
  { label: '+1600', amount: 1600, hint: '10 pulls' },
]

export default function Resources() {
  const { data, actions } = useStore()
  const r = data.resources
  const limited = limitedPulls(r)
  const leftoverJade = r.jade % JADE_PER_PULL

  return (
    <>
      <PageHeader eyebrow="Your stash" title="Stellar Jade & Passes">
        Update these whenever you check your inventory in game. Everything is saved automatically.
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Jade */}
        <section className="panel panel-glow lg:col-span-2">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blossom/15 ring-1 ring-blossom/30">
              <JadeIcon className="h-8 w-8" />
            </span>
            <div>
              <h2 className="heading text-xl">Stellar Jade</h2>
              <p className="text-xs text-slate-400">{JADE_PER_PULL} jade = 1 Warp</p>
            </div>
          </div>

          <NumberField
            id="jade"
            label="Current amount"
            value={r.jade}
            step={160}
            onChange={(v) => actions.setResource('jade', v)}
          />

          <div className="mt-4">
            <div className="label">Quick add</div>
            <div className="flex flex-wrap gap-2">
              {QUICK_JADE.map((q) => (
                <button
                  key={q.label}
                  className="btn-ghost btn flex-col gap-0 px-3 py-2"
                  onClick={() => actions.addResource('jade', q.amount)}
                  title={q.hint}
                >
                  <span className="font-display text-base text-blossom">{q.label}</span>
                  <span className="text-[10px] font-medium text-slate-400">{q.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Totals */}
        <section className="panel flex flex-col justify-between gap-6 bg-gradient-to-br from-space-700/70 to-space-800/60">
          <Stat
            label="Limited Warps"
            icon={<PassIcon className="h-4 w-4" kind="special" />}
            value={limited}
            accent="text-jade"
            sub="Special Passes + jade. Use on Character & Light Cone banners."
          />
          <Stat
            label="Standard Warps"
            icon={<PassIcon className="h-4 w-4" kind="standard" />}
            value={r.standard}
            accent="text-glow"
            sub="Your Star Rail Passes. Use on the Stellar Warp (standard banner)."
          />
          <div className="rounded-xl bg-space-950/50 p-3 text-xs text-slate-400">
            <span className="font-semibold text-slate-200">{leftoverJade}</span> jade left over after
            converting, {JADE_PER_PULL - leftoverJade} more for the next pull.
          </div>
        </section>

        {/* Passes */}
        <section className="panel">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blossom/10 ring-1 ring-blossom/30">
              <PassIcon className="h-8 w-8" kind="special" />
            </span>
            <div>
              <h2 className="heading text-xl">Star Rail Special Pass</h2>
              <p className="text-xs text-slate-400">For limited event banners.</p>
            </div>
          </div>
          <NumberField id="special" label="Owned" value={r.special} onChange={(v) => actions.setResource('special', v)} />
        </section>

        <section className="panel">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-jade/10 ring-1 ring-jade/30">
              <PassIcon className="h-8 w-8" kind="standard" />
            </span>
            <div>
              <h2 className="heading text-xl">Standard Warps</h2>
              <p className="text-xs text-slate-400">Star Rail Passes. Only for the standard banner.</p>
            </div>
          </div>
          <NumberField id="standard" label="Owned" value={r.standard} onChange={(v) => actions.setResource('standard', v)} />
        </section>

        <section className="panel text-sm text-slate-300">
          <h2 className="heading mb-2 text-lg">Good to know</h2>
          <ul className="space-y-2 text-slate-400">
            <li>• Passes are used before jade when you log pulls on the Pity page.</li>
            <li>• Jade counts toward Limited Warps. You can also trade jade for Star Rail Passes in game, but it's rarely worth it.</li>
            <li>• Totals here feed into the Planner automatically.</li>
          </ul>
        </section>
      </div>
    </>
  )
}
