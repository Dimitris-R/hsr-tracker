// ---------------------------------------------------------------
// A tiny "relay" that fetches one page of your Warp history from
// HoYoverse and passes it back to the website.
//
// Why is this needed? Browsers block websites from calling
// HoYoverse's servers directly (a safety rule called CORS), so the
// site asks this small function to make the call instead.
//
// - On Vercel this file runs automatically as  /api/warp-log
// - During  npm run dev  vite.config.js runs the same code locally
//
// Privacy: the authkey in your Warp link is sent in the request
// body (not the address), is only used for this one call, and is
// never saved or printed anywhere.
// ---------------------------------------------------------------

// The only servers we ever talk to. Anything else is refused.
const API_HOSTS = {
  global: 'https://public-operation-hkrpg-sg.hoyoverse.com',
  cn: 'https://public-operation-hkrpg.mihoyo.com',
}

// Warp types the game uses.
//  1 = Stellar Warp (standard)   2 = Departure Warp (beginner)
// 11 = Character Event Warp      12 = Light Cone Event Warp
// 21 = Collaboration Character   22 = Collaboration Light Cone
const ALLOWED_TYPES = new Set(['1', '2', '11', '12', '21', '22'])

// Collaboration Warps live on their own endpoint.
const endpointFor = (type) =>
  type === '21' || type === '22' ? 'getLdGachaLog' : 'getGachaLog'

// Parameters we set ourselves, so we drop any copies from the link.
const PAGING_PARAMS = new Set(['page', 'size', 'gacha_type', 'end_id'])

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Use POST.' })
  }

  let body
  try {
    body = await readJson(req)
  } catch {
    return send(res, 400, { error: 'Request body must be JSON.' })
  }

  const { region, params, gachaType, endId } = body || {}
  const host = API_HOSTS[region]
  if (!host) return send(res, 400, { error: 'Unknown region.' })
  if (!ALLOWED_TYPES.has(String(gachaType))) return send(res, 400, { error: 'Unknown warp type.' })
  if (!params || typeof params !== 'object' || !params.authkey) {
    return send(res, 400, { error: 'Missing authkey.' })
  }
  if (endId !== undefined && !/^\d{1,25}$/.test(String(endId))) {
    return send(res, 400, { error: 'Bad end_id.' })
  }

  // Rebuild the query string with only simple key/value pairs.
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (PAGING_PARAMS.has(key)) continue
    if (!/^[a-z0-9_]{1,40}$/i.test(key)) continue
    if (typeof value !== 'string' || value.length > 4000) continue
    query.set(key, value)
  }
  query.set('gacha_type', String(gachaType))
  query.set('page', '1')
  query.set('size', '20')
  query.set('end_id', String(endId || '0'))

  const url = `${host}/common/hkrpg_gacha_record/api/${endpointFor(String(gachaType))}?${query}`

  try {
    const upstream = await fetch(url, { headers: { Accept: 'application/json' } })
    const data = await upstream.json()
    // Only pass back what the site needs.
    return send(res, 200, {
      retcode: data.retcode,
      message: data.message,
      data: data.data
        ? {
            list: Array.isArray(data.data.list) ? data.data.list : [],
            region_time_zone: data.data.region_time_zone,
          }
        : null,
    })
  } catch {
    return send(res, 502, { error: 'Could not reach HoYoverse. Try again in a minute.' })
  }
}

function send(res, status, payload) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

// Vercel already parses JSON bodies into req.body; the local dev
// server doesn't, so we read the raw stream in that case.
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body
  if (typeof req.body === 'string') return JSON.parse(req.body)
  let raw = ''
  for await (const chunk of req) {
    raw += chunk
    if (raw.length > 20000) throw new Error('too large')
  }
  return JSON.parse(raw)
}
