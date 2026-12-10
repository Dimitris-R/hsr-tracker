import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bannerRunKey,
  cardDataFromHistory,
  cardStats,
  decodeCard,
  encodeCard,
  expectedPity,
} from '../src/lib/luckCard.js'

const five = (banner, name, pity, result, date, gachaId) => ({
  id: `${name}-${date}`,
  banner,
  name,
  pity,
  result,
  date: `${date}T12:00:00.000Z`,
  ...(gachaId ? { gachaId } : {}),
})

const HISTORY = [
  five('character', 'Acheron', 80, 'lost', '2026-01-02', '2001'),
  five('character', 'Acheron', 20, 'guaranteed', '2026-01-10', '2001'),
  five('character', 'Firefly', 70, 'won', '2026-02-01', '2002'),
  five('character', 'Castorice', 60, 'won', '2026-03-01', '2003'),
  five('lightcone', 'Along the Passing Shore', 50, 'won', '2026-01-05', '3001'),
  five('lightcone', 'Whereabouts Should Dreams Rest', 70, 'won', '2026-02-05', '3002'),
  five('standard', 'Welt', 90, 'standard', '2025-06-01'),
  five('standard', 'Bronya', 60, 'standard', '2025-09-01'),
  five('standard', 'Clara', 30, 'standard', '2026-01-01'),
  five('standard', 'Himeko', 75, 'standard', '2026-04-01'),
  five('departure', 'Bailu', 50, 'standard', '2024-01-01'),
]

test('average pity per banner counts every 5★ on that banner', () => {
  const s = cardStats(cardDataFromHistory(HISTORY, 'Kai'))
  assert.equal(s.name, 'Kai')
  assert.equal(s.banners.character.count, 4)
  assert.equal(s.banners.character.avg, (80 + 20 + 70 + 60) / 4)
  assert.equal(s.banners.character.wins, 2)
  assert.equal(s.banners.character.flips, 3)
  assert.equal(s.banners.lightcone.avg, 60)
  assert.equal(s.banners.standard.avg, (90 + 60 + 30 + 75) / 4)
  assert.equal(s.totalFive, 10) // Departure is left out
})

test('last 3 banners groups 5★ by banner run, oldest run dropped', () => {
  const extra = [...HISTORY, five('character', 'Cyrene', 40, 'won', '2026-04-01', '2004')]
  const c = cardStats(cardDataFromHistory(extra)).banners.character
  assert.equal(c.recent.kind, 'banners')
  assert.deepEqual(c.recent.runs.map((r) => r.label), ['Firefly', 'Castorice', 'Cyrene'])
  assert.equal(c.recent.avg, (70 + 60 + 40) / 3)

  // Both Acheron 5★ share a run, so with exactly 3 runs both count.
  const exact = cardStats(cardDataFromHistory(HISTORY)).banners.character
  assert.equal(exact.recent.avg, (80 + 20 + 70 + 60) / 4)
})

test('last 3 banners is hidden until there are 3 banners of history', () => {
  const lc = cardStats(cardDataFromHistory(HISTORY)).banners.lightcone
  assert.deepEqual({ kind: lc.recent.kind, have: lc.recent.have }, { kind: 'missing', have: 2 })
})

test('standard banner uses the last 3 5★', () => {
  const s = cardStats(cardDataFromHistory(HISTORY)).banners.standard
  assert.equal(s.recent.kind, 'pulls')
  assert.equal(s.recent.avg, (60 + 30 + 75) / 3)
})

test('different banners in the same patch are never merged', () => {
  // No banner ids (older import), all in 4.7 phase 1.
  const runs = (list) =>
    cardStats(cardDataFromHistory(list)).banners.character.recent.runs?.map((r) => `${r.label}×${r.count}`) ?? null
  const extra = five('character', 'Seele', 40, 'won', '2026-06-01')
  const history = [
    extra,
    five('character', 'Aeon ★ Aha', 60, 'won', '2026-11-12'),
    five('character', 'Acheron', 50, 'won', '2026-11-20'), // rerun banner, same phase
  ]
  assert.deepEqual(runs(history), ['Seele×1', 'Aeon ★ Aha×1', 'Acheron×1'])

  // The same unit twice in one phase is one banner, ×2.
  const twice = [extra, five('character', 'Pearl', 70, 'won', '2026-10-05'), five('character', 'Aeon ★ Aha', 60, 'won', '2026-11-12'), five('character', 'Aeon ★ Aha', 30, 'won', '2026-11-27')]
  assert.deepEqual(runs(twice), ['Seele×1', 'Pearl×1', 'Aeon ★ Aha×2'])

  // A lost 50/50 joins the guaranteed pull that follows it.
  const loss = [extra, five('character', 'Pearl', 70, 'won', '2026-10-05'), five('character', 'Welt', 80, 'lost', '2026-11-12'), five('character', 'Aeon ★ Aha', 20, 'guaranteed', '2026-11-15')]
  assert.equal(runs(loss).at(-1), 'Aeon ★ Aha×2')

  // A lost 50/50 followed by a WON pull on another unit stays apart.
  const apart = [five('character', 'Pearl', 70, 'won', '2026-10-05'), five('character', 'Welt', 80, 'lost', '2026-11-12'), five('character', 'Acheron', 20, 'won', '2026-11-15')]
  assert.deepEqual(runs(apart), ['Pearl×1', 'Welt (lost 50/50)×1', 'Acheron×1'])
})

test('light cone banners in the same patch are kept apart too', () => {
  const list = [
    five('lightcone', 'Along the Passing Shore', 50, 'won', '2026-12-03'),
    five('lightcone', 'Brighter Than the Sun', 40, 'won', '2026-12-05'),
    five('lightcone', 'Before Dawn', 30, 'won', '2026-12-08'),
  ]
  const lc = cardStats(cardDataFromHistory(list)).banners.lightcone
  assert.equal(lc.recent.kind, 'banners')
  assert.deepEqual(lc.recent.runs.map((r) => r.count), [1, 1, 1])
})

test('5★ without a banner id are grouped by 3-week phase', () => {
  const a = bannerRunKey({ date: '2026-11-12T00:00:00Z' })
  const b = bannerRunKey({ date: '2026-12-01T00:00:00Z' })
  const c = bannerRunKey({ date: '2026-12-03T00:00:00Z' })
  assert.equal(a, b)
  assert.notEqual(b, c)
})

test('expected pity is in a sensible range', () => {
  assert.ok(expectedPity('character') > 55 && expectedPity('character') < 70)
  assert.ok(expectedPity('lightcone') < expectedPity('character'))
})

test('share link round-trips the card', async () => {
  const data = cardDataFromHistory(HISTORY, 'Kai')
  const code = await encodeCard(data)
  assert.match(code, /^[zj][A-Za-z0-9_-]+$/)
  const back = cardStats(await decodeCard(code))
  const orig = cardStats(data)
  for (const id of ['character', 'lightcone', 'standard']) {
    assert.equal(back.banners[id].avg, orig.banners[id].avg)
    assert.equal(back.banners[id].recent.avg, orig.banners[id].recent.avg)
    assert.deepEqual(back.banners[id].pulls.map((p) => [p.name, p.pity, p.result]), orig.banners[id].pulls.map((p) => [p.name, p.pity, p.result]))
  }
  assert.equal(back.name, 'Kai')
})

test('dates of pulls, recent banners and the last import are kept', async () => {
  const data = cardDataFromHistory(HISTORY, 'Kai', '2026-04-20T10:00:00.000Z')
  const s = cardStats(data)
  assert.equal(s.imported, '2026-04-20')
  assert.equal(s.firstDate, '2025-06-01')
  assert.equal(s.lastDate, '2026-04-01')
  // Acheron run had two 5★: show both dates as a range.
  assert.deepEqual(s.banners.character.recent.runs[0], { label: 'Acheron', count: 2, from: '2026-01-02', to: '2026-01-10' })
  assert.equal(s.banners.standard.recent.runs[2].from, '2026-04-01')

  const back = cardStats(await decodeCard(await encodeCard(data)))
  assert.equal(back.imported, '2026-04-20')
  assert.equal(back.firstDate, '2025-06-01')
  assert.deepEqual(back.banners.character.recent.runs, s.banners.character.recent.runs)
})

test('a broken link is rejected', async () => {
  await assert.rejects(decodeCard('zAAAA'))
  await assert.rejects(decodeCard('xabc'))
})
