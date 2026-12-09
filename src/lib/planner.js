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
} from './rules.js'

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
      (income.patchEventPasses ?? 0) * patches +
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
export function fiveStarRate(b, n) {
  if (n >= b.hardPity) return 1
  if (n < b.softPity) return b.baseRate
  return Math.min(1, b.baseRate + (n - b.softPity + 1) * b.softPityStep)
}

// Chance of the next 5★ landing on exactly the 1st, 2nd, 3rd... pull,
// starting from `pity` pulls since the last 5★. (Index 0 = 1st pull.)
function nextFiveStar(b, pity) {
  const out = []
  let stillWaiting = 1
  for (let n = pity + 1; n <= b.hardPity; n++) {
    const rate = fiveStarRate(b, n)
    out.push(stillWaiting * rate)
    stillWaiting *= 1 - rate
  }
  return out
}

// Combine two "how many pulls" chances: pulls for A, then pulls for B.
function addPulls(a, b) {
  const out = new Array(a.length + b.length).fill(0)
  for (let i = 0; i < a.length; i++) {
    if (!a[i]) continue
    for (let j = 0; j < b.length; j++) out[i + j + 1] += a[i] * b[j]
  }
  return out
}

// Chance of getting ONE featured copy on exactly each pull count.
function featuredCopy(b, pity, guaranteed) {
  const first = nextFiveStar(b, pity)
  if (guaranteed) return first
  // Win the 50/50 straight away, or lose it and pull again (guaranteed).
  const loseThenWin = addPulls(first, nextFiveStar(b, 0))
  return loseThenWin.map((p, i) => (first[i] ?? 0) * b.featuredChance + p * (1 - b.featuredChance))
}

// Exact maths for "how many pulls until I have `copies` featured copies".
// Returns a function that answers "chance of success with N pulls",
// plus the average number of pulls needed. This is worked out exactly
// (no random simulation), so it's fast and gives the same answer every time.
export function pullOdds(bannerId, pity, copies) {
  const b = BANNERS[bannerId]
  let dist = featuredCopy(b, pity.pity5, pity.guaranteed)
  const nextCopy = featuredCopy(b, 0, false)
  for (let c = 1; c < copies; c++) dist = addPulls(dist, nextCopy)

  // Running total, so "chance within N pulls" is a quick lookup.
  const cumulative = []
  let total = 0
  let average = 0
  dist.forEach((p, i) => {
    total += p
    average += p * (i + 1)
    cumulative.push(total)
  })
  return {
    averagePulls: Math.round(average),
    chanceWithin(pulls) {
      if (pulls <= 0) return 0
      if (pulls >= cumulative.length) return 1
      return Math.min(1, cumulative[pulls - 1])
    },
  }
}
