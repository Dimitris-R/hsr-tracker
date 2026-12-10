import { useEffect, useState } from 'react'
import { cardStats, decodeCard } from '../lib/luckCard'
import LuckCard from '../components/LuckCard'

// Someone else's card, opened from a share link (#card=...).
export default function SharedCard({ onNavigate }) {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(false)
  const code = window.location.hash.replace(/^#card=/, '')

  useEffect(() => {
    let live = true
    decodeCard(code)
      .then((data) => live && setStats(cardStats(data)))
      .catch(() => live && setError(true))
    return () => {
      live = false
    }
  }, [code])

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-semibold tracking-[0.25em] text-jade/80 uppercase">Shared card</div>
          <h1 className="heading mt-1 text-3xl sm:text-4xl">
            {stats ? `${stats.name || 'A Trailblazer'}'s Pull Luck` : 'Pull Luck'}
          </h1>
        </div>
        <button className="btn-jade btn" onClick={() => onNavigate('card')}>
          Make your own card
        </button>
      </div>

      {error ? (
        <div className="panel text-center text-slate-400">
          This card link is broken or incomplete. Ask for the link again, and make sure it was copied in full.
        </div>
      ) : stats ? (
        <LuckCard stats={stats} />
      ) : (
        <div className="panel text-center text-slate-400">Opening card…</div>
      )}
    </>
  )
}
