// ---------------------------------------------------------------
// The app's saved data lives here.
// Everything is stored in your browser's localStorage, so it stays
// after you close the tab, but only on this browser and device.
// ---------------------------------------------------------------
import { createContext, useContext, useEffect, useState } from 'react'
import { BANNERS, DEFAULT_INCOME, JADE_PER_PULL } from './rules'
import { mergeHistory } from './importer'

const STORAGE_KEY = 'pity-planner:v1'

// What a brand-new user starts with.
export const DEFAULT_DATA = {
  resources: { jade: 0, special: 0, standard: 0 },
  pity: {
    character: { pity5: 0, pity4: 0, guaranteed: false },
    lightcone: { pity5: 0, pity4: 0, guaranteed: false },
    standard: { pity5: 0, pity4: 0, totalPulls: 0 },
  },
  history: [], // list of 5★ results you logged
  income: DEFAULT_INCOME,
  plans: [], // upcoming banners you are saving for
  settings: { spendOnPull: true },
  lastImport: null, // { date, uid, totals } after a Warp history import
}

// Load saved data, and fill in anything missing with defaults
// (useful when we add new features later).
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_DATA
    return mergeDefaults(JSON.parse(raw))
  } catch {
    return DEFAULT_DATA
  }
}

export function mergeDefaults(saved) {
  return {
    ...DEFAULT_DATA,
    ...saved,
    resources: { ...DEFAULT_DATA.resources, ...saved.resources },
    pity: {
      character: { ...DEFAULT_DATA.pity.character, ...saved.pity?.character },
      lightcone: { ...DEFAULT_DATA.pity.lightcone, ...saved.pity?.lightcone },
      standard: { ...DEFAULT_DATA.pity.standard, ...saved.pity?.standard },
    },
    income: { ...DEFAULT_DATA.income, ...saved.income },
    settings: { ...DEFAULT_DATA.settings, ...saved.settings },
    history: Array.isArray(saved.history) ? saved.history : [],
    plans: Array.isArray(saved.plans) ? saved.plans : [],
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  const [data, setData] = useState(load)

  // Save every time the data changes.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Storage can be full or switched off (e.g. some private modes).
      // The site keeps working; it just can't save until that's fixed.
    }
  }, [data])

  // Small helpers so pages don't have to copy nested objects by hand.
  const actions = {
    setResource(key, value) {
      setData((d) => ({ ...d, resources: { ...d.resources, [key]: clampInt(value) } }))
    },
    addResource(key, amount) {
      setData((d) => ({
        ...d,
        resources: { ...d.resources, [key]: clampInt(d.resources[key] + amount) },
      }))
    },
    setPity(banner, patch) {
      setData((d) => ({
        ...d,
        pity: { ...d.pity, [banner]: { ...d.pity[banner], ...patch } },
      }))
    },
    // Record N pulls that did NOT give a 5★.
    // Optionally takes the cost out of your passes and jade.
    addPulls(bannerId, count) {
      setData((d) => {
        const banner = BANNERS[bannerId]
        const p = d.pity[bannerId]
        const next = {
          ...p,
          pity5: Math.min(p.pity5 + count, banner.hardPity - 1),
          pity4: (p.pity4 + count) % 10,
        }
        if (bannerId === 'standard') next.totalPulls = p.totalPulls + count
        const resources = d.settings.spendOnPull
          ? spend(d.resources, banner.pass, count)
          : d.resources
        return { ...d, resources, pity: { ...d.pity, [bannerId]: next } }
      })
    },
    // Record a 5★ you just got. Resets pity and updates the guarantee.
    logFiveStar(bannerId, { name, wonFeatured }) {
      setData((d) => {
        const p = d.pity[bannerId]
        const pulledAt = p.pity5 + 1
        const entry = {
          id: crypto.randomUUID?.() ?? String(Date.now()),
          banner: bannerId,
          name: name || 'Unnamed 5★',
          pity: pulledAt,
          result: BANNERS[bannerId].featuredChance
            ? p.guaranteed
              ? 'guaranteed'
              : wonFeatured
                ? 'won'
                : 'lost'
            : 'standard',
          date: new Date().toISOString(),
        }
        const next = { ...p, pity5: 0, pity4: 0 }
        if (bannerId !== 'standard') {
          // Losing the 50/50 (or 75/25) means the next one is guaranteed.
          next.guaranteed = entry.result === 'lost'
        } else {
          next.totalPulls = p.totalPulls + 1
        }
        const resources = d.settings.spendOnPull
          ? spend(d.resources, BANNERS[bannerId].pass, 1)
          : d.resources
        return {
          ...d,
          resources,
          pity: { ...d.pity, [bannerId]: next },
          history: [entry, ...d.history],
        }
      })
    },
    // Fix a Won/Lost label by hand. If it's the newest 5★ on that banner,
    // the "next 5★ is guaranteed" switch follows it.
    setHistoryResult(id, result) {
      setData((d) => {
        const entry = d.history.find((h) => h.id === id)
        if (!entry || !['character', 'lightcone'].includes(entry.banner)) return d
        const history = d.history.map((h) => (h.id === id ? { ...h, result, override: true } : h))
        const newest = history
          .filter((h) => h.banner === entry.banner)
          .sort((a, b) => b.date.localeCompare(a.date))[0]
        if (newest.id !== id) return { ...d, history }
        const guaranteed = result === 'lost'
        const type = entry.banner === 'character' ? '11' : '12'
        const snap = d.lastImport?.state?.[type]
        return {
          ...d,
          history,
          pity: { ...d.pity, [entry.banner]: { ...d.pity[entry.banner], guaranteed } },
          lastImport: snap
            ? { ...d.lastImport, state: { ...d.lastImport.state, [type]: { ...snap, guaranteed } } }
            : d.lastImport,
        }
      })
    },
    removeHistory(id) {
      setData((d) => ({ ...d, history: d.history.filter((h) => h.id !== id) }))
    },
    setIncome(patch) {
      setData((d) => ({ ...d, income: { ...d.income, ...patch } }))
    },
    setSettings(patch) {
      setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
    },
    addPlan(plan) {
      setData((d) => ({
        ...d,
        plans: [...d.plans, { id: crypto.randomUUID?.() ?? String(Date.now()), ...plan }],
      }))
    },
    updatePlan(id, patch) {
      setData((d) => ({
        ...d,
        plans: d.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }))
    },
    removePlan(id) {
      setData((d) => ({ ...d, plans: d.plans.filter((p) => p.id !== id) }))
    },
    // Use the results of a Warp history import.
    // Older imported 5★ (from before HoYoverse's ~6 month window) are kept.
    applyImport({ pity, history, uid, totals, state }, { removeManual }) {
      setData((d) => ({
        ...d,
        pity,
        history: mergeHistory(d.history, history, { removeManual }),
        lastImport: { date: new Date().toISOString(), uid, totals, state },
      }))
    },
    replaceAll(newData) {
      setData(mergeDefaults(newData))
    },
    resetAll() {
      setData(DEFAULT_DATA)
    },
  }

  return <StoreContext.Provider value={{ data, actions }}>{children}</StoreContext.Provider>
}

// Use this inside any component: const { data, actions } = useStore()
export function useStore() {
  return useContext(StoreContext)
}

// Pay for pulls: use passes first, then Stellar Jade.
function spend(resources, passType, count) {
  const fromPasses = Math.min(resources[passType], count)
  const fromJade = Math.min(
    Math.floor(resources.jade / JADE_PER_PULL),
    count - fromPasses,
  )
  return {
    ...resources,
    [passType]: resources[passType] - fromPasses,
    jade: resources.jade - fromJade * JADE_PER_PULL,
  }
}

function clampInt(value) {
  const n = Math.floor(Number(value))
  return Number.isFinite(n) && n > 0 ? n : 0
}
