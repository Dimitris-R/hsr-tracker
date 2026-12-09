import { useState } from 'react'
import { bannerLabel } from '../lib/rules'
import { StarIcon } from './ui'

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

// 5★ history split into banner tabs, with average pity and 50/50 record.
// Used on the Pity page and on the import review screen.
// Pass onRemove to show a delete button on each row, and scroll to keep
// a long list in a fixed-height box.
export default function FiveStarHistory({ history, onRemove, onSetResult, scroll = false }) {
  const [tab, setTab] = useState('character')
  const tabs = HISTORY_TABS.filter((t) => t.id !== 'other' || history.some((h) => t.match(h.banner)))
  const current = tabs.find((t) => t.id === tab) ?? tabs[0]
  const items = history.filter((h) => current.match(h.banner))

  // Small stats for the selected tab.
  const avgPity = items.length ? Math.round(items.reduce((sum, h) => sum + h.pity, 0) / items.length) : null
  const flips = items.filter((h) => h.result === 'won' || h.result === 'lost')
  const wins = flips.filter((h) => h.result === 'won').length

  return (
    <div>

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
          {flips.length > 0 && onSetResult && (
            <span className="text-xs text-slate-500">Label wrong? Click Won/Lost to switch it.</span>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-500">
          No 5★ on this banner yet. May the Aeons smile on you.
        </div>
      ) : (
        <ul className={`divide-y divide-white/5 ${scroll ? 'max-h-72 overflow-y-auto rounded-xl bg-space-950/40 px-3' : ''}`}>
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
                {onSetResult && (h.result === 'won' || h.result === 'lost') ? (
                  <button
                    className={`chip ${style.cls} cursor-pointer transition hover:brightness-125`}
                    onClick={() => onSetResult(h.id, h.result === 'won' ? 'lost' : 'won')}
                    title="Wrong? Click to switch between Won and Lost"
                  >
                    {style.text} ⇄
                  </button>
                ) : (
                  <span className={`chip ${style.cls}`}>{style.text}</span>
                )}
                {onRemove && (
                <button
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-rose"
                  onClick={() => onRemove(h.id)}
                  aria-label={`Remove ${h.name}`}
                  title="Remove"
                >
                  ✕
                </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
