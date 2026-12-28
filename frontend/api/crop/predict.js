import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
let cachedModel = null

function getModel() {
  if (!cachedModel) {
    const raw = readFileSync(join(__dirname, '..', '_crop_rf_model.json'), 'utf-8')
    cachedModel = JSON.parse(raw)
  }
  return cachedModel
}

function predictTreeProba(node, row, out) {
  let cur = node
  while (!cur.p) {
    cur = row[cur.f] <= cur.t ? cur.l : cur.r
  }
  for (const [clsId, prob] of Object.entries(cur.p)) {
    out[Number(clsId)] += prob
  }
}

const DISCLAIMERS = {
  en: 'Model scores are relative rankings based on the approved Kaggle dataset — NOT a guarantee of yield or profit. Confirm with a soil test and local Krishi Vigyan Kendra expert.',
  hi: 'मॉडल स्कोर स्वीकृत डेटासेट पर आधारित सापेक्ष रैंकिंग हैं — यह उपज या लाभ की गारंटी नहीं है। मिट्टी परीक्षण और स्थानीय कृषि विज्ञान केंद्र विशेषज्ञ से पुष्टि करें।',
  mr: 'मॉडेल स्कोर मंजूर डेटासेटवर आधारित सापेक्ष क्रमवारी आहेत — ही उत्पादन किंवा नफ्याची हमी नाही. माती परीक्षण आणि स्थानिक कृषी विज्ञान केंद्र तज्ज्ञांकडून खात्री करा.',
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed.' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ detail: 'Invalid JSON body.' })
    }
  }

  const header = String(req.headers?.['accept-language'] || '').toLowerCase()
  let lang = 'en'
  if (header.startsWith('hi') || header.includes(',hi')) lang = 'hi'
  else if (header.startsWith('mr') || header.includes(',mr')) lang = 'mr'

  const limits = {
    N: [0, 300],
    P: [0, 300],
    K: [0, 400],
    temperature: [-5, 60],
    humidity: [0, 100],
    ph: [0, 14],
    rainfall: [0, 1500],
  }

  const model = getModel()
  const row = []
  const values = {}

  for (const feat of model.feature_order) {
    const val = Number(body?.[feat])
    const [minV, maxV] = limits[feat]
    if (!Number.isFinite(val) || val < minV || val > maxV) {
      return res.status(422).json({
        detail: `Invalid value for ${feat}. Expected a number between ${minV} and ${maxV}.`,
      })
    }
    values[feat] = val
    row.push(val)
  }

  const nClasses = model.classes.length
  const scores = new Array(nClasses).fill(0)
  for (const tree of model.trees) {
    predictTreeProba(tree, row, scores)
  }
  const nTrees = model.trees.length
  const averaged = scores.map((s, idx) => ({ idx, score: s / nTrees }))
  averaged.sort((a, b) => b.score - a.score)

  const top3 = averaged.slice(0, 3).map(({ idx, score }) => {
    const rounded = Math.round(score * 10000) / 10000
    const notes = []
    for (const feat of ['rainfall', 'temperature', 'ph']) {
      const r = model.feature_ranges?.[feat]
      if (r && (values[feat] < r.min || values[feat] > r.max)) {
        notes.push(`${feat} is outside training range (${r.min}–${r.max})`)
      }
    }
    const baseExp =
      lang === 'hi'
        ? `NPK, pH, तापमान, नमी और वर्षा के आधार पर सापेक्ष स्कोर ${(rounded * 100).toFixed(1)}%।`
        : lang === 'mr'
          ? `NPK, pH, तापमान, आर्द्रता आणि पावसाच्या आधारे सापेक्ष स्कोर ${(rounded * 100).toFixed(1)}%.`
          : `Relative model score ${(rounded * 100).toFixed(1)}% based on NPK, pH, temperature, humidity, and rainfall.`
    return {
      crop: model.classes[idx],
      score: rounded,
      explanation: notes.length ? `${baseExp} Note: ${notes.join('; ')}.` : baseExp,
    }
  })

  return res.status(200).json({
    model_version: model.model_version,
    top_crops: top3,
    disclaimer: DISCLAIMERS[lang],
    saved: false,
    prediction_id: null,
  })
}
