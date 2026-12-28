import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
let cachedSnapshot = null

function getSnapshot() {
  if (!cachedSnapshot) {
    const raw = readFileSync(join(__dirname, '..', '_market_snapshot.json'), 'utf-8')
    cachedSnapshot = JSON.parse(raw)
  }
  return cachedSnapshot
}

function detectLanguage(req) {
  const header = String(req.headers?.['accept-language'] || '').toLowerCase()
  if (header.startsWith('hi') || header.includes(',hi')) return 'hi'
  if (header.startsWith('mr') || header.includes(',mr')) return 'mr'
  return 'en'
}

export default function handler(req, res) {
  const lang = detectLanguage(req)
  let snap
  try {
    snap = getSnapshot()
  } catch {
    const fallbackMessages = {
      en: 'Market snapshot file is unavailable right now.',
      hi: 'बाज़ार स्नैपशॉट फ़ाइल अभी उपलब्ध नहीं है।',
      mr: 'बाजार स्नॅपशॉट फाइल सध्या उपलब्ध नाही.',
    }
    return res.status(200).json({
      source: 'Agmarknet via data.gov.in',
      data_ready: false,
      snapshot_only: true,
      last_updated: null,
      stats: null,
      filters: { states: [], commodities: [] },
      comparison: [],
      series: [],
      message: fallbackMessages[lang],
    })
  }

  const query = req.query && typeof req.query === 'object' ? req.query : {}
  const stateFilter = String(query.state || '').trim()
  const commodityFilter = String(query.commodity || '').trim()
  const searchFilter = String(query.search || '').trim().toLowerCase()
  const sort = String(query.sort || 'modal_desc').trim()
  const hideOutliers = String(query.hide_outliers || '1') !== '0'
  const rawLimit = Number(query.limit || 60)
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.trunc(rawLimit), 1), 120) : 60

  const stateIdx = stateFilter ? snap.states.indexOf(stateFilter) : -1
  const commodityIdx = commodityFilter ? snap.commodities.indexOf(commodityFilter) : -1

  const matched = []
  for (let i = 0; i < snap.rows.length; i += 1) {
    const r = snap.rows[i]
    if (stateFilter && r[0] !== stateIdx) continue
    if (commodityFilter && r[3] !== commodityIdx) continue
    if (hideOutliers && r[9] === 1) continue

    const marketName = snap.markets[r[2]]
    const districtName = snap.districts[r[1]]
    const commodityName = snap.commodities[r[3]]
    if (searchFilter) {
      const hay = `${marketName} ${districtName} ${commodityName} ${snap.states[r[0]]}`.toLowerCase()
      if (!hay.includes(searchFilter)) continue
    }

    matched.push({
      state: snap.states[r[0]],
      district: districtName,
      market: marketName,
      commodity: commodityName,
      variety: snap.varieties[r[4]],
      grade: snap.grades[r[5]],
      arrival_date: snap.arrival_date,
      min_price: r[6],
      max_price: r[7],
      modal_price: r[8],
      outlier: r[9] === 1,
    })
  }

  if (sort === 'modal_asc') {
    matched.sort((a, b) => a.modal_price - b.modal_price)
  } else if (sort === 'market') {
    matched.sort((a, b) => a.market.localeCompare(b.market))
  } else {
    matched.sort((a, b) => b.modal_price - a.modal_price)
  }

  // Chart comparison: top 12 non-outlier quotes for the current view (preferring distinct markets)
  const chartPool = matched.filter((x) => !x.outlier)
  const seenMarkets = new Set()
  const comparison = []
  for (const item of chartPool) {
    const key = `${item.market}|${item.commodity}`
    if (seenMarkets.has(key)) continue
    seenMarkets.add(key)
    const shortLabel =
      item.market.length > 18 ? `${item.market.slice(0, 17)}…` : item.market
    comparison.push({
      label: commodityFilter ? shortLabel : `${shortLabel} (${item.commodity})`,
      market: item.market,
      district: item.district,
      state: item.state,
      commodity: item.commodity,
      min_price: item.min_price,
      modal_price: item.modal_price,
      max_price: item.max_price,
    })
    if (comparison.length >= 12) break
  }

  const messages = {
    en: `Showing real Agmarknet mandi snapshot for ${snap.arrival_date} (1 day only — ${snap.total_rows.toLocaleString('en-IN')} quotes across ${snap.states.length} states). Price forecasting still requires a multi-day historical CSV.`,
    hi: `${snap.arrival_date} का असली Agmarknet मंडी स्नैपशॉट दिख रहा है (केवल 1 दिन — ${snap.states.length} राज्यों में ${snap.total_rows.toLocaleString('en-IN')} भाव)। भविष्य मूल्य अनुमान के लिए अभी बहु-दिवसीय ऐतिहासिक CSV चाहिए।`,
    mr: `${snap.arrival_date} चा खरा Agmarknet मंडी स्नॅपशॉट दाखवत आहे (फक्त 1 दिवस — ${snap.states.length} राज्यांतील ${snap.total_rows.toLocaleString('en-IN')} भाव). भविष्यातील भाव अंदाजासाठी बहु-दिवसीय ऐतिहासिक CSV अजून आवश्यक आहे.`,
  }

  const sortedStates = [...snap.states].sort((a, b) => a.localeCompare(b))
  const sortedCommodities = [...snap.commodities].sort((a, b) => a.localeCompare(b))

  return res.status(200).json({
    source: snap.source,
    data_ready: true,
    snapshot_only: true,
    last_updated: snap.arrival_date,
    stats: {
      total_rows: snap.total_rows,
      states_count: snap.states.length,
      districts_count: snap.districts.length,
      markets_count: snap.markets.length,
      commodities_count: snap.commodities.length,
      filtered_count: matched.length,
      outliers_flagged: snap.outliers_flagged,
    },
    filters: {
      states: sortedStates,
      commodities: sortedCommodities,
    },
    comparison,
    series: matched.slice(0, limit),
    message: messages[lang],
  })
}
