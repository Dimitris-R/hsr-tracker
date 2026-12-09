// Tests for Warp import. Run them with:  npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyseWarps, mergeHistory } from '../src/lib/importer.js'

// ---------- helpers ----------

const emptyData = () => ({
  pity: {
    character: { pity5: 0, pity4: 0, guaranteed: false },
    lightcone: { pity5: 0, pity4: 0, guaranteed: false },
    standard: { pity5: 0, pity4: 0, totalPulls: 0 },
  },
  history: [],
  lastImport: null,
})

// Make `n` Character Warps with increasing ids, oldest first.
// `special` maps position -> [rank, name], e.g. { 9: ['5', 'Clara'] }.
function makeWarps(n, special = {}, firstId = 1000) {
  return Array.from({ length: n }, (_, i) => ({
    id: String(firstId + i),
    uid: '800000001',
    name: special[i]?.[1] ?? 'Three-star thing',
    rank_type: special[i]?.[0] ?? '3',
    time: '2026-06-01 12:00:00',
  }))
}

// What HoYoverse returns: newest first, only the types we pass.
const apiResults = (characterWarps) => ({ 11: [...characterWarps].reverse(), 12: [], 1: [], 2: [], 21: [], 22: [] })

// Run an import and save it like the app does.
function importInto(data, characterWarps, now = new Date()) {
  const result = analyseWarps(apiResults(characterWarps), data)
  return {
    result,
    data: {
      ...data,
      pity: result.pity,
      history: mergeHistory(data.history, result.history, { removeManual: true }),
      lastImport: { date: now.toISOString(), uid: result.uid, totals: result.totals, state: result.state },
    },
  }
}

// The whole account's pull history, oldest first:
// 5★ Clara (standard, so 50/50 lost) at pull 70, 4★ at 75,
// featured 5★ at pull 140 (guaranteed), 4★ at 150, then 20 more pulls.
const everything = makeWarps(170, {
  69: ['5', 'Clara'],
  74: ['4', 'Four'],
  139: ['5', 'Featured Hero'],
  149: ['4', 'Four'],
})

// ---------- tests ----------

test('first import works out pity, guarantee and 5★ history', () => {
  const { result } = importInto(emptyData(), everything)
  assert.equal(result.pity.character.pity5, 30)
  assert.equal(result.pity.character.pity4, 9) // 4★ pity tops out at 9
  assert.equal(result.pity.character.guaranteed, false)
  assert.deepEqual(
    result.history.map((h) => [h.name, h.pity, h.result]).sort(),
    [
      ['Clara', 70, 'lost'],
      ['Featured Hero', 70, 'guaranteed'],
    ],
  )
})

test('importing the exact same pulls again changes nothing', () => {
  const first = importInto(emptyData(), everything)
  const second = importInto(first.data, everything)
  assert.deepEqual(second.data.pity, first.data.pity)
  assert.equal(second.data.history.length, 2)
})

test('overlapping imports never count a pull twice', () => {
  // First import sees pulls 1-100, second sees 50-170 (overlap 50-100).
  const first = importInto(emptyData(), everything.slice(0, 100))
  const second = importInto(first.data, everything.slice(50))

  // Same result as importing everything in one go.
  const once = importInto(emptyData(), everything)
  assert.deepEqual(second.data.pity.character, once.data.pity.character)
  assert.equal(second.data.history.length, 2)
  assert.equal(new Set(second.data.history.map((h) => h.id)).size, 2)
})

test('pity carries over when old pulls have expired from HoYoverse', () => {
  // First import: pulls 1-100. Months later HoYoverse only has 120-170
  // (old ones expired) and there's no new 5★ in them.
  const noNewFive = makeWarps(100, { 69: ['5', 'Clara'] })
  const later = makeWarps(30, {}, 1100) // the next 30 pulls, ids 1100-1129
  const first = importInto(emptyData(), noNewFive)
  assert.equal(first.data.pity.character.pity5, 30)
  assert.equal(first.data.pity.character.guaranteed, true)

  const second = importInto(first.data, later)
  // 30 from before + 30 new = 60, and the guarantee is remembered.
  assert.equal(second.data.pity.character.pity5, 60)
  assert.equal(second.data.pity.character.guaranteed, true)
})

test('pulls logged by hand after an import are not added on top', () => {
  const first = importInto(emptyData(), everything.slice(0, 150))
  // The user clicks "+10 Warps" by hand for 10 pulls they then do in game...
  const handEdited = structuredClone(first.data)
  handEdited.pity.character.pity5 += 10
  // ...then imports again, which includes those same 10 pulls.
  const second = importInto(handEdited, everything.slice(0, 160))
  const once = importInto(emptyData(), everything.slice(0, 160))
  assert.equal(second.data.pity.character.pity5, once.data.pity.character.pity5)
})

test('a 5★ logged by hand and then imported appears only once (when removing hand-logged 5★)', () => {
  const data = emptyData()
  data.history = [{ id: 'manual-1', banner: 'character', name: 'Clara', pity: 70, result: 'lost', date: '2026-06-01T12:00:00.000Z' }]
  const { data: after } = importInto(data, everything)
  assert.equal(after.history.filter((h) => h.name === 'Clara').length, 1)
})

test('older imported 5★ are kept when they expire from HoYoverse', () => {
  const first = importInto(emptyData(), everything.slice(0, 100)) // has Clara
  const second = importInto(first.data, everything.slice(120)) // Clara expired
  assert.ok(second.data.history.some((h) => h.name === 'Clara'))
  assert.ok(second.data.history.some((h) => h.name === 'Featured Hero'))
})

test('a different account starts from scratch', () => {
  const first = importInto(emptyData(), everything)
  const otherAccount = makeWarps(10, {}, 9000).map((w) => ({ ...w, uid: '800000002' }))
  const { result } = importInto(first.data, otherAccount)
  assert.equal(result.pity.character.pity5, 10)
  assert.ok(result.notes.some((n) => n.includes('different account')))
})
