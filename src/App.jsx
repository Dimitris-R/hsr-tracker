import { useCallback, useEffect, useRef, useState } from 'react'
import Layout from './components/Layout'
import Overview from './pages/Overview'
import Resources from './pages/Resources'
import Pity from './pages/Pity'
import Planner from './pages/Planner'
import Settings from './pages/Settings'
import Import from './pages/Import'
import Card from './pages/Card'
import SharedCard from './pages/SharedCard'
import { ConfirmDialog } from './components/ui'
import { PAGES } from './navigation'

// Which component to show for each page id (see navigation.js).
const COMPONENTS = {
  overview: Overview,
  stash: Resources,
  pity: Pity,
  planner: Planner,
  card: Card,
  import: Import,
  shared: SharedCard, // someone else's card, opened from a share link
  settings: Settings,
}

function pageFromHash() {
  const id = window.location.hash.replace('#', '')
  // A shared luck card link looks like  .../#card=<code>
  if (id.startsWith('card=')) return 'shared'
  return PAGES.some((p) => p.id === id) ? id : 'overview'
}

export default function App() {
  const [page, setPage] = useState(pageFromHash)

  // A page can ask to be warned before you leave it (the Import page
  // does while an import is running). `leaveGuard` is then
  // { title, message }, and `pending` is where you were going.
  const [leaveGuard, setLeaveGuard] = useState(null)
  const [pending, setPending] = useState(null)
  const guardRef = useRef(null)
  const pageRef = useRef(page)
  const currentHash = useRef(window.location.hash)
  guardRef.current = leaveGuard
  pageRef.current = page

  // Keep the page in sync with the browser's back / forward buttons.
  // If a page is guarded, put the address back and ask first.
  useEffect(() => {
    const onHash = () => {
      const next = pageFromHash()
      if (guardRef.current && next !== pageRef.current) {
        const target = window.location.hash
        history.replaceState(null, '', currentHash.current || '#')
        setPending({ hash: target })
        return
      }
      currentHash.current = window.location.hash
      setPage(next)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Closing or reloading the tab: the browser shows its own warning.
  useEffect(() => {
    if (!leaveGuard) return
    const onUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [leaveGuard])

  const navigate = (id) => {
    window.location.hash = id
    currentHash.current = `#${id}`
    setPage(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const go = (id) => {
    if (guardRef.current && id !== pageRef.current) {
      setPending({ id })
      return
    }
    navigate(id)
  }

  const confirmLeave = () => {
    const target = pending
    guardRef.current = null
    setLeaveGuard(null)
    setPending(null)
    if (target.id) navigate(target.id)
    else window.location.hash = target.hash // hashchange then moves us
  }

  const cancelLeave = useCallback(() => setPending(null), [])

  const Current = COMPONENTS[page]

  return (
    <Layout page={page} onNavigate={go}>
      {/* key={page} replays the fade-in animation on each page change */}
      <div key={page} className="fade-in">
        <Current onNavigate={go} onLeaveGuard={setLeaveGuard} />
      </div>

      {pending && leaveGuard && (
        <ConfirmDialog
          title={leaveGuard.title}
          message={leaveGuard.message}
          confirmLabel="Leave anyway"
          cancelLabel="Stay here"
          onConfirm={confirmLeave}
          onCancel={cancelLeave}
        />
      )}
    </Layout>
  )
}
