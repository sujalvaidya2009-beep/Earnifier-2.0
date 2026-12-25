import { useState, type FormEvent } from 'react'
import { TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, ComingSoonBadge } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { predictPrice } from '../services/api'

function defaultNextWeek() {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}

export function PricePage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [crop, setCrop] = useState('Onion')
  const [market, setMarket] = useState('Lasalgaon')
  const [forecastDate, setForecastDate] = useState(defaultNextWeek())
  const [recentPrices, setRecentPrices] = useState('1800, 1820, 1850')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    if (!session?.access_token) {
      setError(t('pages.price.loginError'))
      return
    }
    const nums = recentPrices
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
    if (nums.length === 0) {
      setError(t('pages.price.invalidPrices'))
      return
    }
    setLoading(true)
    try {
      const res = await predictPrice(session.access_token, {
        crop: crop.trim(),
        market: market.trim(),
        forecast_date: forecastDate,
        recent_prices: nums,
      })
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <TrendingUp className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.price.title')}</h1>
          <ComingSoonBadge label={t('pages.price.badge')} />
        </div>
        <p className="text-sm text-off-white/75">{t('pages.price.subtitle')}</p>
      </header>

      <form onSubmit={handleSubmit} className="glass-panel grid gap-4 rounded-2xl p-6 sm:grid-cols-2">
        <label className="text-sm font-medium text-off-white/90">
          {t('pages.price.crop')}
          <input
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            required
            className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </label>
        <label className="text-sm font-medium text-off-white/90">
          {t('pages.price.market')}
          <input
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            required
            className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </label>
        <label className="text-sm font-medium text-off-white/90">
          {t('pages.price.forecastDate')}
          <input
            type="date"
            value={forecastDate}
            onChange={(e) => setForecastDate(e.target.value)}
            required
            className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </label>
        <label className="text-sm font-medium text-off-white/90">
          {t('pages.price.recentPrices')}
          <input
            value={recentPrices}
            onChange={(e) => setRecentPrices(e.target.value)}
            required
            className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
          >
            {loading ? t('pages.price.loading') : t('pages.price.submit')}
          </button>
        </div>
      </form>

      {error && <AlertBanner variant="error" message={error} />}
      {result && (
        <div className="glass-panel space-y-3 rounded-2xl p-6">
          <p className="text-sm font-semibold text-accent-lime">
            {t('pages.price.baseline', { value: String(result.baseline_last_known_price) })}
          </p>
          <p className="text-sm text-off-white">
            {t('pages.price.predicted')}{' '}
            {result.predicted_price !== null
              ? `₹${String(result.predicted_price)}`
              : t('pages.price.pending')}
          </p>
          <AlertBanner variant="info" message={String(result.note ?? '')} />
        </div>
      )}
    </div>
  )
}
