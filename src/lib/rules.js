// ---------------------------------------------------------------
// Game rules for Honkai: Star Rail Warps (gacha pulls).
// If the game ever changes these numbers, this is the only file
// you need to edit.
// ---------------------------------------------------------------

// One Warp costs 160 Stellar Jade (or 1 Star Rail Pass).
export const JADE_PER_PULL = 160

// The three banners we track.
// - hardPity: the pull where a 5★ is 100% guaranteed
// - softPity: the pull where your 5★ chance starts climbing fast
// - baseRate: 5★ chance per pull before soft pity
// - softPityStep: how much the chance goes up per pull after soft pity
//   (community estimate, used only for the "chance of success" maths)
// - featuredChance: chance a 5★ is the featured one (50/50 or 75/25)
export const BANNERS = {
  character: {
    id: 'character',
    name: 'Character Event Warp',
    short: 'Character',
    hardPity: 90,
    softPity: 74,
    baseRate: 0.006,
    softPityStep: 0.06,
    featuredChance: 0.5,
    featuredLabel: '50/50',
    pass: 'special',
    accent: 'jade',
    copyLabel: (n) => `E${n - 1}`,
    maxCopies: 7,
  },
  lightcone: {
    id: 'lightcone',
    name: 'Light Cone Event Warp',
    short: 'Light Cone',
    hardPity: 80,
    softPity: 66,
    baseRate: 0.008,
    softPityStep: 0.07,
    featuredChance: 0.75,
    featuredLabel: '75/25',
    pass: 'special',
    accent: 'blossom',
    copyLabel: (n) => `S${n}`,
    maxCopies: 5,
  },
  standard: {
    id: 'standard',
    name: 'Stellar Warp (Standard)',
    short: 'Standard',
    hardPity: 90,
    softPity: 74,
    baseRate: 0.006,
    softPityStep: 0.06,
    featuredChance: null, // no 50/50 on the standard banner
    featuredLabel: null,
    pass: 'standard',
    accent: 'glow',
    selectorAt: 300, // free 5★ character of your choice after 300 pulls
  },
}

// Every 10 pulls guarantees at least one 4★.
export const FOUR_STAR_PITY = 10

// Default income assumptions for the planner: a free-to-play player
// in a normal 6-week patch. Everyone can change them on the Planner page.
//
// Cross-checked in December 2026 against several patch breakdowns
// (Game8, HostedGG F2P income guide (Jul 2026), EnjoyGM 4.7 pull count,
// Wotpack 4.4 jade count, AllThingsHow 4.5 jade count):
//  - Daily Training 60/day, Express Supply Pass 90/day: all sources agree.
//  - Weekly Universe (Divergent Universe / Currency Wars) 225/week:
//    EnjoyGM lists 1,125 for 5 weekly resets (= 225 each).
//  - Endgame (Memory of Chaos, Pure Fiction, Apocalyptic Shadow):
//    2,700 per patch (EnjoyGM 4.7 and Wotpack 4.4 both say 2,700).
//  - Maintenance compensation: 600 per patch (Wotpack, AllThingsHow).
//  - Shop (Embers) reset: 5 Special Passes a month (EnjoyGM, AllThingsHow).
//  - Login / anniversary events: usually 10 Special Passes per patch
//    (AllThingsHow 4.5, EnjoyGM 4.7 lists 20 in a big patch).
//  - Events, story, exploration, achievements, livestream codes: sources
//    range from ~4,500 to ~9,000 per patch, but bigger numbers include
//    one-off extras (e.g. a 4,000 jade Currency Wars update), so we use
//    a cautious 4,000.
//  - Nameless Honor paid tier: ~680 jade + 4 Special Passes (EnjoyGM,
//    HostedGG; AllThingsHow says 690).
export const DEFAULT_INCOME = {
  dailyTraining: true, // 60 jade a day from Daily Training
  supplyPass: false, // Express Supply Pass: 90 jade a day
  weeklyUniverse: 225, // weekly Divergent Universe / Currency Wars reward
  patchJade: 3300, // per patch: endgame modes (2,700) + maintenance (600)
  patchEventJade: 4000, // per patch: events, story, exploration, codes
  patchEventPasses: 10, // per patch: Special Passes from login events
  battlePass: false, // Nameless Honor paid tier: ~680 jade + 4 passes per patch
  monthlySpecialPasses: 5, // monthly shop reset (Embers exchange)
  patchLengthDays: 42, // most versions last 6 weeks
}

export const DAILY_TRAINING_JADE = 60
export const SUPPLY_PASS_JADE = 90
export const BATTLE_PASS_JADE = 680
export const BATTLE_PASS_PASSES = 4

// Names shown for every Warp type, including ones we don't keep pity for.
// (Imported history can contain Departure and Collaboration Warps.)
export const BANNER_LABELS = {
  character: 'Character',
  lightcone: 'Light Cone',
  standard: 'Standard',
  departure: 'Departure',
  'collab-character': 'Collab Character',
  'collab-lightcone': 'Collab Light Cone',
}
export const bannerLabel = (id) => BANNER_LABELS[id] ?? id

// The game's own number for each Warp type, and where it goes here.
export const GACHA_TYPES = [
  { type: '11', banner: 'character', label: 'Character Event Warp' },
  { type: '12', banner: 'lightcone', label: 'Light Cone Event Warp' },
  { type: '1', banner: 'standard', label: 'Stellar Warp' },
  { type: '2', banner: 'departure', label: 'Departure Warp' },
  { type: '21', banner: 'collab-character', label: 'Collaboration Character Warp' },
  { type: '22', banner: 'collab-lightcone', label: 'Collaboration Light Cone Warp' },
]

// 5★ you can get when you LOSE the 50/50 (or 75/25) on an event banner.
// If you pull one of these, the next 5★ is guaranteed.
//
// Since version 3.2 the game lets you pick which characters are in your
// "lose" pool (the Celestial Invitation), and some former limited
// characters were added to it. Add new names here when the game adds more.
export const LOSS_POOL = {
  character: [
    // the original standard 5★
    'Himeko', 'Welt', 'Bronya', 'Gepard', 'Clara', 'Yanqing', 'Bailu',
    // added in version 3.2
    'Seele', 'Blade', 'Fu Xuan',
    // added in version 4.2
    'Yunli', 'Silver Wolf', 'Argenti',
  ],
  lightcone: [
    'Night on the Milky Way',
    'In the Name of the World',
    "But the Battle Isn't Over",
    'Moment of Victory',
    'Something Irreplaceable',
    'Sleep Like the Dead',
    'Time Waits for No One',
  ],
}
