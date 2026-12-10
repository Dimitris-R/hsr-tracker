import { useEffect, useState } from 'react'
import Layout from './components/Layout'
import Overview from './pages/Overview'
import Resources from './pages/Resources'
import Pity from './pages/Pity'
import Planner from './pages/Planner'
import Settings from './pages/Settings'
import Import from './pages/Import'
import Card from './pages/Card'
import SharedCard from './pages/SharedCard'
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

  // Keep the page in sync with the browser's back / forward buttons.
  useEffect(() => {
    const onHash = () => setPage(pageFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id) => {
    window.location.hash = id
    setPage(id)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const Current = COMPONENTS[page]

  return (
    <Layout page={page} onNavigate={go}>
      {/* key={page} replays the fade-in animation on each page change */}
      <div key={page} className="fade-in">
        <Current onNavigate={go} />
      </div>
    </Layout>
  )
}
