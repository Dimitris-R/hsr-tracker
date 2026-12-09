// Tests for the planner's odds. Run them with:  npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fiveStarRate, pullOdds, worstCasePulls } from '../src/lib/planner.js'
import { BANNERS } from '../src/lib/rules.js'

// The old way: simulate lots of players with random numbers.
// Used here to double-check the exact maths.
function simulate(bannerId, pity, copies, pullsAvailable, runs = 20000) {
  const b = BANNERS[bannerId]
  let successes = 0
  let total = 0
  for (let r = 0; r < runs; r++) {
    let count = pity.pity5
    let guaranteed = pity.guaranteed
    let got = 0
    let used = 0
    while (got < copies) {
      used++
      count++
      if (Math.random() < fiveStarRate(b, count)) {
        count = 0
        if (guaranteed || Math.random() < b.featuredChance) {
          got++
          guaranteed = false
        } else guaranteed = true
      }
    }
    if (used <= pullsAvailable) successes++
    total += used
  }
  return { chance: successes / runs, averagePulls: total / runs }
}

const cases = [
  ['character', { pity5: 0, guaranteed: false }, 1, 90],
  ['character', { pity5: 40, guaranteed: true }, 1, 30],
  ['character', { pity5: 70, guaranteed: false }, 2, 200],
  ['lightcone', { pity5: 0, guaranteed: false }, 1, 60],
  ['lightcone', { pity5: 10, guaranteed: false }, 3, 200],
]

for (const [banner, pity, copies, pulls] of cases) {
  test(`exact odds match a big simulation (${banner}, pity ${pity.pity5}, ${copies} copies, ${pulls} pulls)`, () => {
    const exact = pullOdds(banner, pity, copies)
    const sim = simulate(banner, pity, copies, pulls)
    assert.ok(Math.abs(exact.chanceWithin(pulls) - sim.chance) < 0.02, `${exact.chanceWithin(pulls)} vs ${sim.chance}`)
    assert.ok(Math.abs(exact.averagePulls - sim.averagePulls) < 2, `${exact.averagePulls} vs ${sim.averagePulls}`)
  })
}

test('having the worst-case number of pulls is always 100%', () => {
  for (const banner of ['character', 'lightcone']) {
    for (const pity of [{ pity5: 0, guaranteed: false }, { pity5: 50, guaranteed: true }]) {
      for (const copies of [1, 3]) {
        const worst = worstCasePulls(banner, pity, copies)
        assert.equal(pullOdds(banner, pity, copies).chanceWithin(worst), 1)
        assert.ok(pullOdds(banner, pity, copies).chanceWithin(worst - 1) < 1)
      }
    }
  }
})

test('no pulls means no chance', () => {
  assert.equal(pullOdds('character', { pity5: 0, guaranteed: true }, 1).chanceWithin(0), 0)
})
