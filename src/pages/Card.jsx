import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { cardDataFromHistory, cardLink, cardStats, encodeCard } from '../lib/luckCard'
import { PageHeader } from '../components/ui'
import LuckCard from '../components/LuckCard'

// Make your "My Pull Luck" card and a link to share it.
export default function Card({ onNavigate }) {
  const { data, actions } = useStore()
  const name = data.settings.cardName ?? ''
  const importedAt = data.lastImport?.date ?? null
  const cardData = useMemo(
    () => cardDataFromHistory(data.history, name, importedAt),
    [data.history, name, importedAt],
  )
  const stats = useMemo(() => cardStats(cardData), [cardData])

  const [link, setLink] = useState('')
  const [status, setStatus] = useState('')

  // A made link is a snapshot, so hide it when the card changes.
  const [linkFor, setLinkFor] = useState(null)
  const shownLink = linkFor === cardData ? link : ''

  async function makeLink() {
    if (!data.lastImport) return
    try {
      const url = cardLink(await encodeCard(cardData))
      setLink(url)
      setLinkFor(cardData)
      setStatus('')
      try {
        await navigator.clipboard.writeText(url)
        setStatus('Link copied to your clipboard.')
      } catch {
        setStatus('Link ready. Copy it from the box below.')
      }
    } catch {
      setStatus("Couldn't make the link. Try again.")
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shownLink)
      setStatus('Link copied to your clipboard.')
    } catch {
      setStatus('Select the link and copy it by hand.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'My Pull Luck', text: 'My Honkai: Star Rail pull luck', url: shownLink })
    } catch {
      // Closing the share sheet counts as an error; nothing to do.
    }
  }

  return (
    <>
      <PageHeader eyebrow="Share your luck" title="My Pull Luck">
        Your average pity on each banner, worked out from your 5★ history. Make a link to show it to friends.
        They see the card only, never the rest of your data.
      </PageHeader>

      {/* The card is only made from pulls imported from the game. */}
      {!data.lastImport ? (
        <section className="panel panel-glow flex flex-col items-center gap-4 py-10 text-center">
          <div className="text-xs font-semibold tracking-[0.25em] text-jade/80 uppercase">Import needed</div>
          <h2 className="heading text-2xl">Import your Warps from the game first</h2>
          <p className="max-w-lg text-sm text-slate-400">
            The luck card is built from your real Warp history, so it can only be made after you import your
            pulls from Honkai: Star Rail. It takes about a minute.
          </p>
          <button className="btn-jade btn" onClick={() => onNavigate('import')}>
            Import from game
          </button>
        </section>
      ) : (
        <>
      {stats.totalFive === 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-jade/30 bg-gradient-to-r from-jade/10 via-blossom/10 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-semibold text-slate-100">Your card is empty</div>
            <div className="text-sm text-slate-400">Your import didn't find any 5★ yet. Import again after your next 5★.</div>
          </div>
          <button className="btn-jade btn shrink-0" onClick={() => onNavigate('import')}>
            Import from game
          </button>
        </div>
      )}

      <section className="panel panel-glow mb-5">
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label className="label" htmlFor="card-name">
              Name on the card
            </label>
            <input
              id="card-name"
              className="input"
              placeholder="Trailblazer"
              maxLength={32}
              value={name}
              onChange={(e) => actions.setSettings({ cardName: e.target.value })}
            />
          </div>
          <button className="btn-jade btn" onClick={makeLink} disabled={stats.totalFive === 0}>
            Create share link
          </button>
        </div>

        {shownLink && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input
              className="input font-mono text-xs"
              readOnly
              value={shownLink}
              onFocus={(e) => e.target.select()}
              aria-label="Share link"
            />
            <div className="flex shrink-0 gap-2">
              <button className="btn-ghost btn" onClick={copy}>
                Copy
              </button>
              {typeof navigator !== 'undefined' && navigator.share && (
                <button className="btn-ghost btn" onClick={share}>
                  Share
                </button>
              )}
              <a className="btn-ghost btn" href={shownLink} target="_blank" rel="noreferrer">
                Open
              </a>
            </div>
          </div>
        )}
        {status && <p className="mt-2 text-sm text-jade">{status}</p>}
        <p className="mt-3 text-xs text-slate-500">
          The link holds a copy of the card as it is now. After new pulls, make a new link. Your UID is not included.
        </p>
      </section>

      <LuckCard stats={stats} />
        </>
      )}
    </>
  )
}
