// ---------------------------------------------------------------
// Warp history import.
// 1. Read the Warp link the PowerShell script copied.
// 2. Ask our /api/warp-log relay for every page of every Warp type.
// 3. Work out pity, 50/50 guarantee and 5★ history from the results.
// ---------------------------------------------------------------
import { BANNERS, FOUR_STAR_PITY, GACHA_TYPES, STANDARD_FIVE_STARS } from './rules'

// Turns the pasted link into the pieces the relay needs.
// Throws an Error with a friendly message if the link looks wrong.
export function parseWarpLink(text) {
  const raw = (text || '').trim()
  const start = raw.indexOf('https://')
  if (start === -1) throw new Error("That doesn't look like a link. It should start with https://")

  let url
  try {
    url = new URL(fixAuthkey(raw.slice(start).split(/\s/)[0]))
  } catch {
    throw new Error("That link couldn't be read. Try running the script again and pasting the new link.")
  }

  const params = {}
  url.searchParams.forEach((value, key) => {
    params[key] = value
  })
  if (!params.authkey) {
    throw new Error('The link is missing its authkey. Run the script again after opening Warp > View Details in the game.')
  }

  // Always ask for English names so we can spot standard 5★.
  params.lang = 'en'

  const host = url.host
  const region = /hoyoverse\.com|webstatic-sea|hkrpg-api-os|api-os-takumi/.test(host) ? 'global' : 'cn'
  return { region, params }
}

// Some links contain an authkey that isn't URL-encoded (it has raw
// "+" or "=" in it). Encode it so it survives being read.
function fixAuthkey(link) {
  const m = link.match(/authkey=([^&#]+)/)
  if (m && m[1].includes('=') && !m[1].includes('%')) {
    return link.replace(m[0], `authkey=${encodeURIComponent(m[1])}`)
  }
  return link
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Friendly messages for the errors HoYoverse sends back.
function explain(retcode, message) {
  if (message === 'authkey timeout' || retcode === -101) {
    return 'This Warp link has expired (they last about a day). Open Warp > View Details in the game, run the script again and paste the new link.'
  }
  if (retcode === -100 || /authkey/i.test(message || '')) {
    return "HoYoverse didn't accept this link. Run the script again and paste the new link."
  }
  if (retcode === -110) return 'HoYoverse says we are asking too fast. Wait a minute and try again.'
  return `HoYoverse returned an error: ${message || retcode}`
}

// Fetch every page of one Warp type. Newest Warp comes first.
async function fetchType(link, type, onPage, signal) {
  const all = []
  let endId = '0'
  for (let page = 1; page < 500; page++) {
    if (signal?.aborted) throw new Error('Import cancelled.')
    const res = await fetch('./api/warp-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ region: link.region, params: link.params, gachaType: type, endId }),
      signal,
    })
    if (res.status === 404) {
      throw new Error(
        "The import relay isn't running here. Use `npm run dev` on your PC, or host the site on Vercel. See the README.",
      )
    }
    const json = await res.json().catch(() => null)
    if (!json) throw new Error('Got an unreadable reply. Try again in a minute.')
    if (json.error) throw new Error(json.error)
    if (json.retcode !== 0) throw new Error(explain(json.retcode, json.message))

    const list = json.data?.list ?? []
    all.push(...list)
    onPage?.(all.length)
    if (list.length < 20) break
    endId = list[list.length - 1].id
    await sleep(350) // be gentle with HoYoverse's servers
  }
  return all
}

// Fetch every Warp type, reporting progress as we go.
// onProgress receives { [type]: { count, done } }.
export async function fetchAllWarps(link, onProgress, signal) {
  const progress = {}
  const results = {}
  for (const { type } of GACHA_TYPES) {
    progress[type] = { count: 0, done: false }
  }
  onProgress?.({ ...progress })
  for (const { type } of GACHA_TYPES) {
    results[type] = await fetchType(
      link,
      type,
      (count) => {
        progress[type] = { count, done: false }
        onProgress?.({ ...progress })
      },
      signal,
    )
    progress[type] = { count: results[type].length, done: true }
    onProgress?.({ ...progress })
  }
  return results
}

// Turn the raw Warp lists into pity numbers and 5★ history.
// `current` is the user's saved data, used when the history is too
// short to know something (HoYoverse only keeps about 6 months).
export function analyseWarps(results, current) {
  const pity = structuredClone(current.pity)
  const history = []
  const notes = []
  const totals = {}
  let uid = null

  for (const { type, banner, label } of GACHA_TYPES) {
    // API gives newest first; we walk oldest to newest.
    const warps = [...(results[type] ?? [])].reverse()
    totals[banner] = warps.length
    if (!warps.length) continue
    uid = uid || warps[0].uid

    const tracked = BANNERS[banner] // only character / lightcone / standard
    const pool = STANDARD_FIVE_STARS[banner] // only for event banners
    let p5 = 0
    let p4 = 0
    let guaranteed = null // unknown until we see a 5★
    let sawFive = false

    for (const w of warps) {
      p5++
      p4++
      if (w.rank_type === '5') {
        let result = 'standard'
        if (pool) {
          const isStandard = pool.includes(w.name)
          result = guaranteed ? 'guaranteed' : isStandard ? 'lost' : 'won'
          guaranteed = isStandard
        } else if (banner.startsWith('collab')) {
          result = 'collab'
        }
        history.push({
          id: `warp-${w.id}`,
          banner,
          name: w.name,
          pity: p5,
          result,
          date: toIso(w.time),
          imported: true,
        })
        p5 = 0
        p4 = 0
        sawFive = true
      } else if (w.rank_type === '4') {
        p4 = 0
      }
    }

    if (!tracked) continue
    const next = { ...pity[banner] }
    next.pity5 = Math.min(p5, tracked.hardPity - 1)
    next.pity4 = Math.min(p4, FOUR_STAR_PITY - 1)
    if (pool) {
      if (guaranteed !== null) next.guaranteed = guaranteed
    }
    if (banner === 'standard') {
      next.totalPulls = Math.max(current.pity.standard.totalPulls, warps.length)
    }
    if (!sawFive) {
      notes.push(
        `No 5★ on the ${label} in the history HoYoverse keeps (about 6 months), so your real pity there could be higher than ${next.pity5}.`,
      )
    }
    pity[banner] = next
  }

  history.sort((a, b) => b.date.localeCompare(a.date))
  return { pity, history, totals, uid, notes }
}

// "2026-11-20 18:04:12" -> ISO string. The time is in the server's
// time zone; for a history list that's close enough.
function toIso(time) {
  const d = new Date(String(time).replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}
