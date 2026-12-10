// ---------------------------------------------------------------
// Warp history import.
// 1. Read the Warp link the PowerShell script copied.
// 2. Ask our /api/warp-log relay for every page of every Warp type.
// 3. Work out pity, 50/50 guarantee and 5★ history from the results.
// ---------------------------------------------------------------
import { BANNERS, FOUR_STAR_PITY, GACHA_TYPES, LOSS_POOL } from './rules.js'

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

// Warp ids are big numbers stored as text; they go up over time.
const newerThan = (id, lastId) => BigInt(id) > BigInt(lastId)

// Bump this when the way we label wins and losses changes. Saved
// snapshots from an older version are ignored, so the next import
// re-checks every 5★ HoYoverse still has with the new rules.
export const RULES_VERSION = 2

// Work out the featured (rate-up) 5★ of each banner, keyed by gacha_id.
// Every banner run has its own gacha_id, so this stays right when old
// characters get reruns or join the lose pool.
//  1. A 5★ that is NOT in the lose pool can only be the featured one.
//  2. A 5★ pulled while guaranteed is always the featured one.
function findFeatured(warps, pool) {
  const featured = new Map()
  for (const w of warps) {
    if (w.rank_type === '5' && w.gacha_id && !pool.includes(w.name)) featured.set(w.gacha_id, w.name)
  }
  // Walk through once to learn from guaranteed pulls too.
  let guaranteed = false
  for (const w of warps) {
    if (w.rank_type !== '5') continue
    if (guaranteed) {
      if (w.gacha_id && !featured.has(w.gacha_id)) featured.set(w.gacha_id, w.name)
      guaranteed = false
    } else {
      guaranteed = isLoss(w, featured, pool)
    }
  }
  return featured
}

// Did this 5★ lose the 50/50? If we know the banner's featured 5★,
// compare names; otherwise fall back to the lose pool list.
function isLoss(w, featured, pool) {
  const f = w.gacha_id && featured.get(w.gacha_id)
  return f ? w.name !== f : pool.includes(w.name)
}

// Turn the raw Warp lists into pity numbers and 5★ history.
//
// Repeat imports: after each import we save a small "snapshot" per Warp
// type (the newest Warp id seen, plus pity at that moment). Next time,
// only Warps NEWER than that id are counted, starting from the snapshot.
// So pulls that show up in both imports are never counted twice, and
// pity stays right even after HoYoverse drops pulls older than ~6 months.
export function analyseWarps(results, current) {
  const pity = structuredClone(current.pity)
  const history = []
  const notes = []
  const totals = {}
  const state = {}

  // Which account is this? (every Warp record carries its UID)
  const firstWarp = Object.values(results).flat()[0]
  const uid = firstWarp?.uid ?? null

  // Use the last import's snapshot only if it's the same account.
  const last = current.lastImport
  const sameAccount = last?.state && (!last.uid || !uid || last.uid === uid)
  const snapshots = sameAccount ? last.state : {}

  // Won/Lost labels the user fixed by hand always win.
  const overrides = new Map(current.history.filter((h) => h.override).map((h) => [h.id, h.result]))
  if (last?.state && !sameAccount) {
    notes.push(`This is a different account (UID ${uid}) from your last import, so everything was counted from scratch.`)
  }
  // HoYoverse keeps about 6 months. If the last import is older than ~5
  // months, some pulls since then may already be gone.
  const longAgo = last?.date && Date.now() - new Date(last.date).getTime() > 150 * 24 * 60 * 60 * 1000

  for (const { type, banner, label } of GACHA_TYPES) {
    // API gives newest first; we walk oldest to newest.
    const all = [...(results[type] ?? [])].reverse()
    const snapshot = snapshots[type]
    const snap = snapshot?.v === RULES_VERSION ? snapshot : null
    totals[banner] = all.length

    // Only the Warps we haven't counted before.
    const warps = snap ? all.filter((w) => newerThan(w.id, snap.lastId)) : all
    if (snap && longAgo && all.length && newerThan(all[0].id, snap.lastId)) {
      notes.push(
        `It's been a while since your last import, so some ${label} pulls expired on HoYoverse's side before we could count them. Pity there may be a bit low.`,
      )
    }

    const tracked = BANNERS[banner] // only character / lightcone / standard
    const pool = LOSS_POOL[banner] // only for event banners
    const featured = pool ? findFeatured(all, pool) : null
    let p5 = snap?.pity5 ?? 0
    let p4 = snap?.pity4 ?? 0
    let guaranteed = snap ? snap.guaranteed : null // null = unknown so far
    let sawFive = snap?.sawFive ?? false

    for (const w of warps) {
      p5++
      p4++
      if (w.rank_type === '5') {
        let result = 'standard'
        const forced = overrides.get(`warp-${w.id}`)
        if (pool) {
          result = forced ?? (guaranteed ? 'guaranteed' : isLoss(w, featured, pool) ? 'lost' : 'won')
          guaranteed = result === 'lost'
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
          // Which banner run it came from (used by the luck card).
          ...(w.gacha_id ? { gachaId: String(w.gacha_id) } : {}),
          ...(forced && pool ? { override: true } : {}),
        })
        p5 = 0
        p4 = 0
        sawFive = true
      } else if (w.rank_type === '4') {
        p4 = 0
      }
    }

    // Remember where we got to, for next time.
    const newestId = warps.length ? warps[warps.length - 1].id : snap?.lastId
    const totalSeen = (snap?.totalSeen ?? 0) + warps.length
    if (newestId) {
      state[type] = { v: RULES_VERSION, lastId: newestId, pity5: p5, pity4: p4, guaranteed, sawFive, totalSeen }
    }

    if (!tracked || (!snap && !all.length)) continue
    const next = { ...pity[banner] }
    next.pity5 = Math.min(p5, tracked.hardPity - 1)
    next.pity4 = Math.min(p4, FOUR_STAR_PITY - 1)
    if (pool && guaranteed !== null) next.guaranteed = guaranteed
    if (banner === 'standard') {
      next.totalPulls = snap ? totalSeen : Math.max(current.pity.standard.totalPulls, totalSeen)
    }
    if (!sawFive) {
      notes.push(
        `No 5★ on the ${label} in the history HoYoverse keeps (about 6 months), so your real pity there could be higher than ${next.pity5}.`,
      )
    }
    pity[banner] = next
  }

  history.sort((a, b) => b.date.localeCompare(a.date))
  return { pity, history, totals, uid, notes, state }
}

// Combine newly imported 5★ with the ones already saved.
// The same Warp (same id) is only ever kept once.
export function mergeHistory(existing, imported, { removeManual }) {
  const byId = new Map()
  for (const h of existing) {
    if (!h.imported && removeManual) continue
    byId.set(h.id, h)
  }
  for (const h of imported) byId.set(h.id, h)
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date))
}

// "2026-11-20 18:04:12" -> ISO string. The time is in the server's
// time zone; for a history list that's close enough.
function toIso(time) {
  const d = new Date(String(time).replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}
