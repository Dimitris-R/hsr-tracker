import { useRef, useState } from 'react'
import { useStore } from '../lib/store'
import { PageHeader } from '../components/ui'

export default function Settings() {
  const { data, actions } = useStore()
  const fileInput = useRef(null)
  const [message, setMessage] = useState(null)
  const [confirmReset, setConfirmReset] = useState(false)

  // Download all your data as a .json file.
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `pity-planner-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ ok: true, text: 'Backup downloaded.' })
  }

  // Load a .json backup file.
  const importData = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (typeof parsed !== 'object' || !parsed.resources) throw new Error('bad file')
      actions.replaceAll(parsed)
      setMessage({ ok: true, text: 'Backup restored.' })
    } catch {
      setMessage({ ok: false, text: 'That file does not look like a Pity Planner backup.' })
    }
    e.target.value = ''
  }

  return (
    <>
      <PageHeader eyebrow="Your data" title="Backup & Reset">
        Your data lives only in this browser. Download a backup before clearing your browser data, or to move
        to another device.
      </PageHeader>

      <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
        <section className="panel panel-glow">
          <h2 className="heading text-lg">Download backup</h2>
          <p className="mt-1 mb-4 text-sm text-slate-400">Saves everything to a small .json file.</p>
          <button className="btn-gold btn w-full" onClick={exportData}>
            Download
          </button>
        </section>

        <section className="panel">
          <h2 className="heading text-lg">Restore backup</h2>
          <p className="mt-1 mb-4 text-sm text-slate-400">Replaces what is here with a backup file.</p>
          <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" onChange={importData} />
          <button className="btn-ghost btn w-full" onClick={() => fileInput.current.click()}>
            Choose file
          </button>
        </section>

        <section className="panel sm:col-span-2">
          <h2 className="heading text-lg">Start over</h2>
          <p className="mt-1 mb-4 text-sm text-slate-400">Erase all jade, pity, history and plans. This can't be undone.</p>
          {confirmReset ? (
            <div className="flex flex-wrap gap-2">
              <button
                className="btn-danger btn"
                onClick={() => {
                  actions.resetAll()
                  setConfirmReset(false)
                  setMessage({ ok: true, text: 'All data erased.' })
                }}
              >
                Yes, erase everything
              </button>
              <button className="btn-ghost btn" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-danger btn" onClick={() => setConfirmReset(true)}>
              Erase all data
            </button>
          )}
        </section>

        {message && (
          <div
            className={`rounded-xl p-3 text-sm sm:col-span-2 ${
              message.ok ? 'bg-mint/10 text-mint ring-1 ring-mint/30' : 'bg-rose/10 text-rose ring-1 ring-rose/30'
            }`}
          >
            {message.text}
          </div>
        )}
      </div>
    </>
  )
}
