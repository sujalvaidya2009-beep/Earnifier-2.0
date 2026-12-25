import { useEffect, useState } from 'react'
import { CloudSun, Droplets, Wind } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import heroImage from '../assets/hero-farmland.jpg'
import { AlertBanner, LoadingState } from '../components/StatusUI'
import { fetchWeather, type WeatherResponse } from '../services/api'

const CITIES = [
  { name: 'Pune, Maharashtra', lat: 18.5204, lon: 73.8567 },
  { name: 'Nashik, Maharashtra', lat: 19.9975, lon: 73.7898 },
  { name: 'Nagpur, Maharashtra', lat: 21.1458, lon: 79.0882 },
  { name: 'Indore, Madhya Pradesh', lat: 22.7196, lon: 75.8577 },
  { name: 'Ludhiana, Punjab', lat: 30.901, lon: 75.8573 },
]

export function WeatherPage() {
  const { t } = useTranslation()
  const [cityIdx, setCityIdx] = useState(0)
  const [weather, setWeather] = useState<WeatherResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const city = CITIES[cityIdx]
    setLoading(true)
    setError(null)
    fetchWeather(city.lat, city.lon)
      .then(setWeather)
      .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
      .finally(() => setLoading(false))
  }, [cityIdx, t])

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl border border-off-white/15 p-8 sm:p-10">
        <img
          src={heroImage}
          alt={t('pages.weather.title')}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-bg-dark/95 via-forest-deep/85 to-bg-dark/60"
          aria-hidden="true"
        />
        <div className="relative space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/85 text-accent-lime ring-1 ring-accent-green/40 backdrop-blur-md">
              <CloudSun className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold text-off-white sm:text-4xl">
              {t('pages.weather.title')}
            </h1>
          </div>
          <p className="text-xs text-off-white/80">{t('pages.weather.sourceNote')}</p>
        </div>

        <select
          aria-label={t('pages.weather.selectCity')}
          value={cityIdx}
          onChange={(e) => setCityIdx(Number(e.target.value))}
          className="relative rounded-xl border border-off-white/25 bg-bg-dark/80 px-4 py-2.5 text-sm font-medium text-off-white backdrop-blur-md"
        >
          {CITIES.map((c, idx) => (
            <option key={c.name} value={idx} className="bg-forest-deep">
              {c.name}
            </option>
          ))}
        </select>
      </header>

      {error && <AlertBanner variant="error" message={error} />}
      {loading && <LoadingState message={t('pages.weather.loading')} />}

      {!loading && weather && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-off-white/70">{t('pages.weather.temperature')}</p>
              <p className="mt-2 text-3xl font-extrabold text-accent-lime">
                {weather.current.temperature_2m ?? '—'}°C
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="flex items-center gap-1.5 text-xs text-off-white/70">
                <Droplets className="h-3.5 w-3.5 text-accent-green" aria-hidden="true" />
                {t('pages.weather.humidityRain')}
              </p>
              <p className="mt-2 text-2xl font-bold text-off-white">
                {weather.current.relative_humidity_2m ?? '—'}% ·{' '}
                {weather.current.precipitation ?? 0} mm
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="flex items-center gap-1.5 text-xs text-off-white/70">
                <Wind className="h-3.5 w-3.5 text-accent-green" aria-hidden="true" />
                {t('pages.weather.windSpeed')}
              </p>
              <p className="mt-2 text-2xl font-bold text-off-white">
                {weather.current.wind_speed_10m ?? '—'} km/h
              </p>
            </div>
          </div>

          <div className="glass-panel overflow-x-auto rounded-2xl p-5">
            <h2 className="mb-3 text-lg font-bold text-off-white">
              {t('pages.weather.forecastTitle')}
            </h2>
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b border-off-white/10 text-xs text-off-white/70">
                <tr>
                  <th className="py-2">{t('pages.weather.colDate')}</th>
                  <th className="py-2">{t('pages.weather.colMaxMin')}</th>
                  <th className="py-2">{t('pages.weather.colRain')}</th>
                  <th className="py-2">{t('pages.weather.colChance')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-off-white/10">
                {(weather.daily.time ?? []).map((day, i) => (
                  <tr key={day}>
                    <td className="py-2.5 font-medium text-off-white">{day}</td>
                    <td className="py-2.5 text-off-white/85">
                      {weather.daily.temperature_2m_max?.[i]}° / {weather.daily.temperature_2m_min?.[i]}°
                    </td>
                    <td className="py-2.5 text-accent-lime">
                      {weather.daily.precipitation_sum?.[i]} mm
                    </td>
                    <td className="py-2.5 text-off-white/80">
                      {weather.daily.precipitation_probability_max?.[i] ?? '—'}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-off-white/60">{weather.terms_note}</p>
        </div>
      )}
    </div>
  )
}
