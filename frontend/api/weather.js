export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ detail: 'Method not allowed.' })
  }

  const lat = Number(req.query?.lat)
  const lon = Number(req.query?.lon)

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return res.status(422).json({ detail: 'Provide valid lat (-90..90) and lon (-180..180).' })
  }

  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}` +
    '&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
    '&timezone=Asia%2FKolkata&forecast_days=7'

  try {
    const resp = await fetch(url)
    if (!resp.ok) {
      return res.status(502).json({ detail: 'Weather service (Open-Meteo) is temporarily unreachable.' })
    }
    const data = await resp.json()
    return res.status(200).json({
      source: 'Open-Meteo (https://open-meteo.com/)',
      terms_note: 'Free for non-commercial use; check Open-Meteo license before commercial launch.',
      latitude: lat,
      longitude: lon,
      current: data.current || {},
      daily: data.daily || {},
    })
  } catch {
    return res.status(502).json({ detail: 'Weather service (Open-Meteo) is temporarily unreachable.' })
  }
}
