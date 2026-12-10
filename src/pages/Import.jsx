import { useEffect, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { GACHA_TYPES, bannerLabel } from '../lib/rules'
import { analyseWarps, fetchAllWarps, parseWarpLink } from '../lib/importer'
import { PageHeader, StarIcon, Toggle } from '../components/ui'
import FiveStarHistory from '../components/FiveStarHistory'

// Build the one-line PowerShell command for whatever address the site
// is running on (localhost while developing, or your real website).
function scriptCommand() {
  const base = new URL('./get-warp-link.ps1', window.location.href).href
  return `iwr -useb ${base} | iex`
}

// Warnings shown if you try to leave the page at the wrong moment.
const LEAVE_WARNINGS = {
  loading: {
    title: 'Your import is still running',
    message:
      'Leaving this page stops the import, and you will have to paste your Warp link and start again. Leave anyway?',
  },
  review: {
    title: "Your import isn't saved yet",
    message: 'Your Warps were downloaded but not saved. Leaving now throws them away. Leave anyway?',
  },
}

export default function Import({ onNavigate, onLeaveGuard }) {
  const { data, actions } = useStore()
  const [linkText, setLinkText] = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | review | done | error
  const [error, setError] = useState('')
  const [progress, setProgress] = useState({})
  const [result, setResult] = useState(null)
  const [removeManual, setRemoveManual] = useState(true)
  const [copied, setCopied] = useState(false)
  const abortRef = useRef(null)

  // Ask before leaving while an import runs or waits to be saved.
  useEffect(() => {
    onLeaveGuard?.(LEAVE_WARNINGS[status] ?? null)
  }, [status, onLeaveGuard])

  // If you leave anyway, stop asking HoYoverse for more pages.
  useEffect(
    () => () => {
      abortRef.current?.abort()
      onLeaveGuard?.(null)
    },
    [onLeaveGuard],
  )

  const command = scriptCommand()

  const copyCommand = async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the user can still select the text */
    }
  }

  const startImport = async () => {
    setError('')
    let link
    try {
      link = parseWarpLink(linkText)
    } catch (e) {
      setError(e.message)
      setStatus('error')
      return
    }
    setStatus('loading')
    abortRef.current = new AbortController()
    try {
      const raw = await fetchAllWarps(link, setProgress, abortRef.current.signal)
      setResult(analyseWarps(raw, data))
      setStatus('review')
    } catch (e) {
      setError(e.name === 'AbortError' ? 'Import cancelled.' : e.message)
      setStatus('error')
    } finally {
      // Forget the link (and its authkey) as soon as we're done with it.
      setLinkText('')
    }
  }

  const apply = () => {
    actions.applyImport(result, { removeManual })
    setStatus('done')
  }

  return (
    <>
      <PageHeader eyebrow="Import" title="Import your Warp history">
        Fill in your pity, 50/50 guarantee and 5★ history straight from the game in about a minute. Works on Windows
        PCs with the game installed.
      </PageHeader>

      {data.lastImport && status === 'idle' && (
        <div className="mb-5 rounded-xl bg-mint/10 p-3 text-sm text-mint ring-1 ring-mint/30">
          Last import: {new Date(data.lastImport.date).toLocaleString()}. Import again any time to catch up.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {/* ---------- Step 1 ---------- */}
          <Step n={1} title="Open your Warp history in the game">
            <p>
              Start Honkai: Star Rail on this PC. Open <b>Warp</b>, then click <b>View Details</b> (bottom left) and
              wait for the history list to load. This saves a fresh history link on your PC.
            </p>
          </Step>

          {/* ---------- Step 2 ---------- */}
          <Step n={2} title="Run the link finder in PowerShell">
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Press the <b>Windows key</b>, type <b>PowerShell</b> and press <b>Enter</b>.
              </li>
              <li>Copy the command below, paste it into the blue window (right-click pastes) and press Enter.</li>
              <li>
                When it says <span className="text-mint">Warp link copied</span>, come back here.
              </li>
            </ol>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <code className="flex-1 overflow-x-auto rounded-xl bg-space-950/80 px-3.5 py-2.5 text-sm whitespace-nowrap text-jade ring-1 ring-white/10">
                {command}
              </code>
              <button className="btn-jade btn shrink-0" onClick={copyCommand}>
                {copied ? 'Copied!' : 'Copy command'}
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              The script only reads the game's files to find the link and copies it to your clipboard.{' '}
              <a className="text-jade underline" href="./get-warp-link.ps1" target="_blank" rel="noreferrer">
                Read the script
              </a>
              .
            </p>
          </Step>

          {/* ---------- Step 3 ---------- */}
          <Step n={3} title="Paste the link and import">
            <textarea
              className="input min-h-24 font-mono text-xs"
              placeholder="Paste your Warp link here (Ctrl + V)"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              disabled={status === 'loading'}
              spellCheck={false}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="btn-jade btn"
                onClick={startImport}
                disabled={!linkText.trim() || status === 'loading'}
              >
                {status === 'loading' ? 'Importing…' : 'Import my Warps'}
              </button>
              {status === 'loading' && (
                <button className="btn-ghost btn" onClick={() => abortRef.current?.abort()}>
                  Cancel
                </button>
              )}
            </div>

            {status === 'error' && (
              <div className="mt-3 rounded-xl bg-rose/10 p-3 text-sm text-rose ring-1 ring-rose/30">{error}</div>
            )}
            {(status === 'loading' || status === 'review') && <Progress progress={progress} />}
          </Step>

          {status === 'review' && result && (
            <Review result={result} removeManual={removeManual} setRemoveManual={setRemoveManual} onApply={apply} onCancel={() => setStatus('idle')} />
          )}

          {status === 'done' && (
            <div className="panel panel-glow text-center">
              <StarIcon className="mx-auto mb-2 h-8 w-8 text-glow" />
              <h2 className="heading text-xl">Import complete!</h2>
              <p className="mt-1 text-sm text-slate-400">Your pity counters and 5★ history are up to date.</p>
              <button
                className="btn-jade btn mt-4"
                onClick={() => {
                  onNavigate('pity')
                  setTimeout(() => document.getElementById('history')?.scrollIntoView({ behavior: 'smooth' }), 400)
                }}
              >
                See my 5★ history
              </button>
            </div>
          )}
        </div>

        <Help />
      </div>
    </>
  )
}

function Step({ n, title, children }) {
  return (
    <section className="panel">
      <div className="flex gap-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-jade to-blossom font-display text-lg font-bold text-space-950">
          {n}
        </span>
        <div className="min-w-0 flex-1 text-sm leading-relaxed text-slate-300">
          <h2 className="heading mb-2 text-lg">{title}</h2>
          {children}
        </div>
      </div>
    </section>
  )
}

function Progress({ progress }) {
  return (
    <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
      {GACHA_TYPES.map(({ type, label }) => {
        const p = progress[type]
        return (
          <li key={type} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2">
            <span className="text-slate-300">{label}</span>
            <span className={`font-display tabular-nums ${p?.done ? 'text-mint' : 'text-slate-400'}`}>
              {p ? `${p.count}${p.done ? ' ✓' : '…'}` : '–'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Review({ result, removeManual, setRemoveManual, onApply, onCancel }) {
  const { pity, history, totals, notes } = result
  const total = Object.values(totals).reduce((a, b) => a + b, 0)
  return (
    <section className="panel panel-glow">
      <h2 className="heading text-xl">Check before saving</h2>
      <p className="mt-1 text-sm text-slate-400">
        Found <b className="text-slate-100">{total}</b> Warps and <b className="text-slate-100">{history.length}</b>{' '}
        5★. Here's what your tracker will show:
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {['character', 'lightcone', 'standard'].map((id) => (
          <div key={id} className="rounded-xl bg-white/[0.03] p-3">
            <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{bannerLabel(id)}</div>
            <div className="font-display text-2xl font-bold text-white">{pity[id].pity5} pity</div>
            {id !== 'standard' && (
              <div className={`text-xs ${pity[id].guaranteed ? 'text-mint' : 'text-slate-400'}`}>
                {pity[id].guaranteed ? 'Next 5★ guaranteed' : id === 'lightcone' ? 'On 75/25' : 'On 50/50'}
              </div>
            )}
          </div>
        ))}
      </div>

      {history.length > 0 && (
        <div className="mt-5">
          <FiveStarHistory history={history} scroll />
        </div>
      )}

      {notes.map((n) => (
        <p key={n} className="mt-3 rounded-xl bg-glow/10 p-3 text-xs text-glow ring-1 ring-glow/30">
          {n}
        </p>
      ))}

      <div className="mt-4">
        <Toggle
          label="Remove 5★ I logged by hand"
          hint="Avoids duplicates if you already logged some of these yourself."
          checked={removeManual}
          onChange={setRemoveManual}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button className="btn-jade btn" onClick={onApply}>
          Save to my tracker
        </button>
        <button className="btn-ghost btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  )
}

function Help() {
  return (
    <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
      <section className="panel text-sm text-slate-300">
        <h2 className="heading mb-2 text-lg">Good to know</h2>
        <ul className="space-y-2 text-slate-400">
          <li>
            • <b className="text-slate-200">Your link is private.</b> It works like a temporary password for your
            Warp history. Don't share it. This site never saves it.
          </li>
          <li>
            • <b className="text-slate-200">Links expire</b> after about a day. Just repeat the steps for a new one.
          </li>
          <li>
            • <b className="text-slate-200">HoYoverse keeps about 6 months</b> of history. Import every few months
            and older 5★ stay saved here.
          </li>
          <li>• Your UID alone can't be used. The game only shares history through this link.</li>
        </ul>
      </section>

      <section className="panel text-sm">
        <h2 className="heading mb-2 text-lg">Something went wrong?</h2>
        <dl className="space-y-3 text-slate-400">
          <div>
            <dt className="font-semibold text-slate-200">"Could not find the log file"</dt>
            <dd>Open the game on this PC at least once, then try again.</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-200">"No Warp link found"</dt>
            <dd>In the game, open Warp → View Details and let the list load, then run the command again.</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-200">"This Warp link has expired"</dt>
            <dd>Re-open View Details in the game and run the command again for a fresh link.</dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-200">PowerShell shows red text about scripts</dt>
            <dd>Make sure you copied the whole command with the button above.</dd>
          </div>
        </dl>
      </section>
    </aside>
  )
}

