// ---------------------------------------------------------------
// "My Pull Luck" card: statistics from your 5★ history, and the
// shareable link that carries them.
//
// The link holds everything the card needs (no server involved),
// packed into the part of the address after "#card=".
// ---------------------------------------------------------------
import { BANNERS } from './rules.js'
import { fiveStarRate } from './planner.js'

// Banners shown on the card, in order.
export const CARD_BANNERS = ['character', 'lightcone', 'standard']

// How many recent banners the "recent" average looks at.
export const RECENT_BANNERS = 3

// ---------- Which banner run was a 5★ pulled on? ----------
// Imported Warps carry the game's own banner id (gachaId), which is
// different for every banner run. Older or hand-logged 5★ don't, so we
// fall back to the 3-week phase the pull happened in: event banners
// change every 21 days, counted from a known phase start.
const PHASE_ANCHOR = Date.UTC(2026, 10, 11) // 4.7 phase 1 began on 2026-11-11
const PHASE_MS = 21 * 24 * 60 * 60 * 1000

export function phaseIndex(date) {
  const t = new Date(date).getTime()
  if (!Number.isFinite(t)) return 0
  return Math.floor((t - PHASE_ANCHOR) / PHASE_MS)
}

export function bannerRunKey(entry) {
  if (entry.gachaId) return `g${entry.gachaId}`
  return `p${phaseIndex(entry.date)}`
}

// Give each 5★ (oldest first, one banner type) the banner run it
// belongs to. Several event banners run in the same phase (a new unit
// plus reruns), so a run is also tied to its featured unit:
//  - a won or guaranteed 5★ IS the featured unit of its banner
//  - a lost 5★ joins the guaranteed 5★ that follows it on the same
//    banner (or phase), since that is the banner it was lost on;
//    with no such pull it stays a run of its own.
// So two 5★ only share a run when they are the same unit (or a loss
// and the guarantee it led to).
export function assignRuns(entries) {
  return entries.map((e, i) => {
    const base = bannerRunKey(e)
    if (e.result !== 'lost') return `${base}|${e.name}`
    const next = entries[i + 1]
    if (next && next.result === 'guaranteed' && bannerRunKey(next) === base) return `${base}|${next.name}`
    return `${base}|lost#${i}`
  })
}

// ---------- Expected average pity (for the "luck" verdict) ----------
// Worked out exactly from the same 5★ rates the Planner uses.
const expectedCache = {}
export function expectedPity(bannerId) {
  if (expectedCache[bannerId]) return expectedCache[bannerId]
  const b = BANNERS[bannerId]
  let waiting = 1
  let avg = 0
  for (let n = 1; n <= b.hardPity; n++) {
    const rate = fiveStarRate(b, n)
    avg += waiting * rate * n
    waiting *= 1 - rate
  }
  expectedCache[bannerId] = avg
  return avg
}

const average = (list) => (list.length ? list.reduce((s, x) => s + x, 0) / list.length : null)

// ---------- Stats for one banner ----------
// `entries` are 5★ results on that banner: { pity, result, name, date?, run }
// where `run` says which banner run it came from (see bannerRunKey).
export function bannerStats(bannerId, entries) {
  // Oldest first, so the pull chart reads left to right like a timeline.
  const pulls = [...entries].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  const pities = pulls.map((p) => p.pity)
  const avg = average(pities)
  const expected = expectedPity(bannerId)

  const flips = pulls.filter((p) => p.result === 'won' || p.result === 'lost')
  const wins = flips.filter((p) => p.result === 'won').length

  // Recent banners: the last 3 banner runs you got a 5★ on.
  // The standard banner never changes, so there it's the last 3 5★.
  let recent = null
  if (bannerId === 'standard') {
    if (pulls.length >= RECENT_BANNERS) {
      const last = pulls.slice(-RECENT_BANNERS)
      recent = {
        kind: 'pulls',
        avg: average(last.map((p) => p.pity)),
        pulls: last,
        runs: last.map((p) => ({ label: p.name, count: 1, from: p.date ?? null, to: p.date ?? null })),
      }
    }
  } else {
    const runs = []
    for (const p of pulls) {
      const run = runs.find((r) => r.key === p.run)
      if (run) run.pulls.push(p)
      else runs.push({ key: p.run, pulls: [p] })
    }
    // Runs are in the order you first got a 5★ on them (oldest first).
    if (runs.length >= RECENT_BANNERS) {
      const last = runs.slice(-RECENT_BANNERS)
      const lastPulls = last.flatMap((r) => r.pulls)
      recent = {
        kind: 'banners',
        avg: average(lastPulls.map((p) => p.pity)),
        pulls: lastPulls,
        // `from` / `to`: when your 5★ on that banner were pulled, so a
        // viewer can see how long ago that banner ran.
        runs: last.map((r) => ({
          // Name the run after its featured 5★, not one that lost the 50/50.
          label: r.pulls.some((p) => p.result !== 'lost')
            ? r.pulls.find((p) => p.result !== 'lost').name
            : `${r.pulls[0].name} (lost 50/50)`,
          count: r.pulls.length,
          from: r.pulls[0].date ?? null,
          to: r.pulls[r.pulls.length - 1].date ?? null,
        })),
      }
    }
    if (!recent) recent = { kind: 'missing', have: runs.length }
  }
  if (!recent) recent = { kind: 'missing', have: pulls.length }

  return {
    id: bannerId,
    count: pulls.length,
    totalPulls: pities.reduce((s, x) => s + x, 0),
    avg,
    expected,
    // Positive = luckier than expected (fewer pulls per 5★).
    luck: avg === null ? null : (expected - avg) / expected,
    best: pulls.length ? Math.min(...pities) : null,
    worst: pulls.length ? Math.max(...pities) : null,
    flips: flips.length,
    wins,
    pulls,
    recent,
  }
}

// ---------- Stats for the whole card ----------
// cardData: { name, created, banners: { character: entries, ... } }
export function cardStats(cardData) {
  const banners = {}
  for (const id of CARD_BANNERS) banners[id] = bannerStats(id, cardData.banners[id] ?? [])
  const all = CARD_BANNERS.flatMap((id) => banners[id].pulls)
  const dates = all.map((p) => p.date).filter(Boolean).sort()
  return {
    name: cardData.name,
    created: cardData.created,
    imported: cardData.imported || null, // day of the last Warp import
    firstDate: dates[0] ?? null, // oldest 5★ on the card
    lastDate: dates[dates.length - 1] ?? null, // newest 5★ on the card
    banners,
    totalFive: all.length,
    totalPulls: all.reduce((s, p) => s + p.pity, 0),
  }
}

// "2026-02-01T12:00:00Z" -> "2026-02-01"
const dayOf = (date) => (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date) ? date.slice(0, 10) : null)

// Dates travel in the link as whole days since 1970 (shorter than text).
const DAY_MS = 24 * 60 * 60 * 1000
const toDayNumber = (day) => (day ? Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS) : null)
const fromDayNumber = (n) =>
  Number.isFinite(n) && n > 0 && n < 100000 ? new Date(n * DAY_MS).toISOString().slice(0, 10) : null

// "2026-02-01" -> "Feb 1, 2026" (in the reader's own language).
export function formatDay(day, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!day) return ''
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { ...opts, timeZone: 'UTC' })
}

// Whole days between two "YYYY-MM-DD" days (b - a).
export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS)
}

// Turn the saved 5★ history into card data.
// `importedAt` is when the Warp history was last imported.
export function cardDataFromHistory(history, name = '', importedAt = null) {
  const banners = {}
  for (const id of CARD_BANNERS) {
    const list = history
      .filter((h) => h.banner === id && Number(h.pity) > 0)
      .sort((a, b) => a.date.localeCompare(b.date))
    const runs = assignRuns(list)
    banners[id] = list
      .map((h, i) => ({
        name: h.name,
        pity: Number(h.pity),
        result: h.result,
        date: dayOf(h.date),
        run: runs[i],
        order: i,
      }))
  }
  return {
    name: name.trim().slice(0, 32),
    created: new Date().toISOString().slice(0, 10),
    imported: dayOf(importedAt),
    banners,
  }
}

// A short word for how lucky an average is.
export function luckLabel(luck) {
  if (luck === null) return null
  if (luck >= 0.15) return { text: 'Blessed by the Aeons', tone: 'mint' }
  if (luck >= 0.05) return { text: 'Lucky', tone: 'mint' }
  if (luck > -0.05) return { text: 'Right on average', tone: 'jade' }
  if (luck > -0.15) return { text: 'Unlucky', tone: 'rose' }
  return { text: 'Cursed by the Aeons', tone: 'rose' }
}

// ---------- Share link ----------
// Compact form: { v, n, c, i, b: { character: [[name, pity, result, run, day]] } }
// Run keys become small numbers, results become one letter, dates
// become day numbers. `i` is the day of the last import. Links made
// before dates were added simply have no dates.
const RESULT_CODE = { won: 'w', lost: 'l', guaranteed: 'g', standard: 's' }
const CODE_RESULT = Object.fromEntries(Object.entries(RESULT_CODE).map(([k, v]) => [v, k]))

export function packCard(cardData) {
  const b = {}
  for (const id of CARD_BANNERS) {
    const runIds = new Map()
    b[id] = (cardData.banners[id] ?? []).map((p) => {
      if (!runIds.has(p.run)) runIds.set(p.run, runIds.size)
      return [p.name, p.pity, RESULT_CODE[p.result] ?? 's', runIds.get(p.run), toDayNumber(p.date)]
    })
  }
  return { v: 1, n: cardData.name || '', c: cardData.created, i: toDayNumber(cardData.imported), b }
}

export function unpackCard(packed) {
  if (!packed || packed.v !== 1 || typeof packed.b !== 'object') throw new Error('bad card')
  const banners = {}
  for (const id of CARD_BANNERS) {
    const list = Array.isArray(packed.b[id]) ? packed.b[id] : []
    banners[id] = list
      .filter((row) => Array.isArray(row) && Number(row[1]) > 0)
      .map(([name, pity, code, run, day], i) => ({
        name: String(name ?? '').slice(0, 60),
        pity: Math.min(Math.floor(Number(pity)), BANNERS[id].hardPity),
        result: CODE_RESULT[code] ?? 'standard',
        run: `r${Number(run) || 0}`,
        date: fromDayNumber(Number(day)),
        order: i,
      }))
  }
  return {
    name: String(packed.n ?? '').slice(0, 32),
    created: typeof packed.c === 'string' ? packed.c.slice(0, 10) : '',
    imported: fromDayNumber(Number(packed.i)),
    banners,
  }
}

// Text <-> URL-safe base64.
function toBase64Url(bytes) {
  let bin = ''
  for (const byte of bytes) bin += String.fromCharCode(byte)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function fromBase64Url(text) {
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function streamBytes(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

// Card data -> text for the link. Squeezed with deflate when the
// browser supports it ("z" prefix), plain otherwise ("j" prefix).
export async function encodeCard(cardData) {
  const bytes = new TextEncoder().encode(JSON.stringify(packCard(cardData)))
  if (typeof CompressionStream !== 'undefined') {
    return 'z' + toBase64Url(await streamBytes(bytes, new CompressionStream('deflate-raw')))
  }
  return 'j' + toBase64Url(bytes)
}

// Text from a link -> card data. Throws if the link is broken.
export async function decodeCard(text) {
  const kind = text[0]
  let bytes = fromBase64Url(text.slice(1))
  if (kind === 'z') bytes = await streamBytes(bytes, new DecompressionStream('deflate-raw'))
  else if (kind !== 'j') throw new Error('bad card')
  return unpackCard(JSON.parse(new TextDecoder().decode(bytes)))
}

// Full link to share.
export function cardLink(code, location = window.location) {
  return `${location.origin}${location.pathname}#card=${code}`
}
