// ---------------------------------------------------------------
// Maths for the planner: how many pulls you will have by a date,
// and how many you need for the thing you want.
// ---------------------------------------------------------------
import {
  BANNERS,
  BATTLE_PASS_JADE,
  BATTLE_PASS_PASSES,
  DAILY_TRAINING_JADE,
  JADE_PER_PULL,
  SUPPLY_PASS_JADE,
} from './rules'

const DAY_MS = 24 * 60 * 60 * 1000

// Whole days from today until a date string like "2027-01-15".
export function daysUntil(dateString, today = new Date()) {
  if (!dateString) return 0
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const [y, m, d] = dateString.split('-').map(Number)
  const end = new Date(y, m - 1, d)
  return Math.max(0, Math.round((end - start) / DAY_MS))
}

// How many times the 1st of a month happens between today and the date.
// The shop restocks its passes on the 1st.
function monthResets(days, today = new Date()) {
  let count = 0
  const cursor = new Date(today.getFullYear(), today.getMonth() + 1, 1)
  const end = new Date(today.getTime() + days * DAY_MS)
  while (cursor <= end) {
    count++
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return count
}

// Estimate what you will earn over the next `days` days.
export function projectIncome(income, days) {
  const daily =
    (income.dailyTraining ? DAILY_TRAINING_JADE : 0) +
    (income.supplyPass ? SUPPLY_PASS_JADE : 0)
  const weeks = Math.floor(days / 7)
  const patches = days / (income.patchLengthDays || 42)

  const jade = Math.floor(
    daily * days +
      income.weeklyUniverse * weeks +
      (income.patchJade + income.patchEventJade) * patches +
      (income.battlePass ? BATTLE_PASS_JADE * patches : 0),
  )
  const specialPasses = Math.floor(
    income.monthlySpecialPasses * monthResets(days) +
      (income.battlePass ? BATTLE_PASS_PASSES * patches : 0),
  )
  return { jade, specialPasses }
}

// Total limited pulls: special passes + what your jade can buy.
export function limitedPulls(resources) {
  return resources.special + Math.floor(resources.jade / JADE_PER_PULL)
}

export function standardPulls(resources) {
  return resources.standard + Math.floor(resources.jade / JADE_PER_PULL)
}

// Worst case: how many pulls are needed to be 100% sure of getting
// `copies` copies of the featured 5★.
export function worstCasePulls(bannerId, pity, copies) {
  const b = BANNERS[bannerId]
  const firstCopy = b.hardPity - pity.pity5 + (pity.guaranteed ? 0 : b.hardPity)
  return firstCopy + (copies - 1) * b.hardPity * 2
}

// Chance of a 5★ on pull number `n` (1-based) since the last 5★.
function fiveStarRate(b, n) {
  if (n >= b.hardPity) return 1
  if (n < b.softPity) return b.baseRate
  return Math.min(1, b.baseRate + (n - b.softPity + 1) * b.softPityStep)
}

// Simulate many players with your pity and pulls, and count how
// many get the copies they want. Returns a number from 0 to 1,
// plus the average number of pulls it took.
export function simulate(bannerId, pity, copies, pullsAvailable, runs = 4000) {
  const b = BANNERS[bannerId]
  let successes = 0
  let totalUsed = 0
  for (let r = 0; r < runs; r++) {
    let count = pity.pity5
    let guaranteed = pity.guaranteed
    let got = 0
    let used = 0
    // keep pulling until we get the copies (cap so it always ends)
    while (got < copies && used < 2000) {
      used++
      count++
      if (Math.random() < fiveStarRate(b, count)) {
        count = 0
        if (guaranteed || Math.random() < b.featuredChance) {
          got++
          guaranteed = false
        } else {
          guaranteed = true
        }
      }
    }
    if (used <= pullsAvailable) successes++
    totalUsed += used
  }
  return { chance: successes / runs, averagePulls: Math.round(totalUsed / runs) }
}
