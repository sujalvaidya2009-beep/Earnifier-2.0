function detectLanguage(req) {
  const header = String(req.headers?.['accept-language'] || '').toLowerCase()
  if (header.startsWith('hi') || header.includes(',hi')) return 'hi'
  if (header.startsWith('mr') || header.includes(',mr')) return 'mr'
  return 'en'
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ detail: 'Method not allowed.' })
  }

  const lang = detectLanguage(req)
  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const crop = String(body.crop || '').trim()
  const market = String(body.market || '').trim()
  const forecast_date = String(body.forecast_date || '').trim()
  const rawPrices = Array.isArray(body.recent_prices) ? body.recent_prices : []
  const prices = rawPrices.map(Number).filter((n) => Number.isFinite(n) && n > 0)

  if (!crop || !market || !forecast_date || prices.length === 0) {
    return res.status(400).json({
      detail: 'Please provide crop, market, forecast date, and at least one positive recent price.',
    })
  }

  const baseline = prices[prices.length - 1]

  const notes = {
    en: 'The Random Forest price forecast model is not trained yet because no approved Agmarknet CSV dataset has been loaded. Showing your last entered price as the honest baseline only.',
    hi: 'स्वीकृत Agmarknet CSV डेटासेट लोड न होने के कारण मूल्य पूर्वानुमान मॉडल अभी प्रशिक्षित नहीं है। अभी केवल आपका अंतिम दर्ज मूल्य आधार (बेसलाइन) के रूप में दिखाया गया है।',
    mr: 'मंजूर Agmarknet CSV डेटासेट लोड नसल्यामुळे भाव अंदाज मॉडेल अद्याप प्रशिक्षित नाही. सध्या फक्त तुम्ही टाकलेला शेवटचा भाव बेसलाइन म्हणून दाखवला आहे.',
  }

  return res.status(200).json({
    status: 'model_pending',
    crop,
    market,
    forecast_date,
    baseline_last_known_price: baseline,
    predicted_price: null,
    note: notes[lang],
  })
}
