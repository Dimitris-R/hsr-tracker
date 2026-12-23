// ---------------------------------------------------------------
// Upcoming and current event banners, so the Planner can offer them
// as a list instead of typing a name.
//
// How to update: add or edit entries below when HoYoverse posts drip
// marketing (a new character reveal) or the official banner
// announcement for a version. Banners whose end date has passed are
// hidden automatically, so old entries can stay or be deleted.
//
// Fields:
//   name     character or Light Cone name, as shown in game
//   banner   'character' or 'lightcone'
//   version  game version, e.g. '4.8'
//   phase    1 or 2 (or 'both' for banners that run all version)
//   start    first day (YYYY-MM-DD, server time)
//   end      last day you can pull (YYYY-MM-DD, server time)
//   status   'announced' = official banner announcement with dates
//            'revealed'  = official drip marketing, banner dates are
//                          still an estimate from the usual schedule
//   rerun    true if the character has had a banner before
//   note     optional short note shown to the user
// ---------------------------------------------------------------

// The day this list was last checked against official announcements.
export const BANNERS_CHECKED_ON = '2026-12-23'

export const UPCOMING_BANNERS = [
  // ----- Version 4.7 (Nov 11 – Dec 22, 2026) -----
  { name: 'Aeon ★ Aha', banner: 'character', version: '4.7', phase: 'both', start: '2026-11-11', end: '2026-12-22', status: 'announced', rerun: false },
  { name: 'Upon the First Echo of "Aha"', banner: 'lightcone', version: '4.7', phase: 'both', start: '2026-11-11', end: '2026-12-22', status: 'announced', rerun: false },
  { name: 'Acheron', banner: 'character', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },
  { name: 'Dan Heng • Imbibitor Lunae', banner: 'character', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },
  { name: 'Jing Yuan', banner: 'character', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },
  { name: 'Along the Passing Shore', banner: 'lightcone', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },
  { name: 'Brighter Than the Sun', banner: 'lightcone', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },
  { name: 'Before Dawn', banner: 'lightcone', version: '4.7', phase: 2, start: '2026-12-02', end: '2026-12-22', status: 'announced', rerun: true },

  // ----- Version 4.8 (Dec 23, 2026 – Jan 31, 2027) -----
  // Zenless Zone Zero collaboration on normal Event Warps. The last banners
  // close Feb 1 at 03:59 (UTC+8). That is Jan 31 on the Europe and America
  // servers, so Jan 31 is the last day that is safe to plan for everywhere.
  { name: 'Ellen', banner: 'character', version: '4.8', phase: 'both', start: '2026-12-23', end: '2027-01-31', status: 'announced', rerun: false, note: 'Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America.' },
  { name: 'Astra Yao', banner: 'character', version: '4.8', phase: 'both', start: '2026-12-23', end: '2027-01-31', status: 'announced', rerun: false, note: 'One free copy for logging in before 5.0 ends. The banner is for extra copies. Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America.' },
  { name: 'No Shifts on Rainy Days', banner: 'lightcone', version: '4.8', phase: 'both', start: '2026-12-23', end: '2027-01-31', status: 'announced', rerun: false, note: "Ellen's signature Light Cone. Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America." },
  { name: 'Shine Bright Like Her', banner: 'lightcone', version: '4.8', phase: 'both', start: '2026-12-23', end: '2027-01-31', status: 'announced', rerun: false, note: "Astra Yao's signature Light Cone. Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America." },
  { name: 'Robin • Summeretto', banner: 'character', version: '4.8', phase: 1, start: '2026-12-23', end: '2027-01-13', status: 'announced', rerun: true },
  { name: 'Rise and Sing', banner: 'lightcone', version: '4.8', phase: 1, start: '2026-12-23', end: '2027-01-13', status: 'announced', rerun: true },
  { name: 'Aventurine • Waveflair', banner: 'character', version: '4.8', phase: 2, start: '2027-01-13', end: '2027-01-31', status: 'announced', rerun: true, note: 'Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America.' },
  { name: 'Summer Rides the Surf', banner: 'lightcone', version: '4.8', phase: 2, start: '2027-01-13', end: '2027-01-31', status: 'announced', rerun: true, note: 'Ends Feb 1 at 03:59 (UTC+8), which is still Jan 31 in Europe and America.' },

  // ----- Version 5.0 (expected from Feb 1, 2027) -----
  // Shown in the official 5.0 character preview. Phases are not announced, so
  // both use the phase 1 estimate (the earlier date) until they are.
  { name: 'Firefly • Afterflare', banner: 'character', version: '5.0', phase: 1, start: '2027-02-01', end: '2027-02-22', status: 'revealed', rerun: false, note: 'Officially revealed for 5.0. Phase and dates are an estimate.' },
  { name: 'Hearthlorn', banner: 'character', version: '5.0', phase: 1, start: '2027-02-01', end: '2027-02-22', status: 'revealed', rerun: false, note: 'Officially revealed for 5.0. Phase and dates are an estimate.' },
]

// Banners you can still plan for (not ended yet), soonest first.
export function plannableBanners(today = new Date()) {
  const pad = (n) => String(n).padStart(2, '0')
  const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  return UPCOMING_BANNERS.filter((b) => b.end >= todayStr).sort(
    (a, b) => a.start.localeCompare(b.start) || a.banner.localeCompare(b.banner),
  )
}
