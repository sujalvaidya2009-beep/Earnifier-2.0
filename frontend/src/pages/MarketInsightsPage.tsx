import { useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import harvestImage from '../assets/mandi-harvest.jpg'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { fetchMarketInsights } from '../services/api'

export function MarketInsightsPage() {
  const { t } = useTranslation()
  const [data, setData] = useState<{
    source: string
    data_ready: boolean
    last_updated: string | null
    message: string
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchMarketInsights()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-3xl border border-off-white/15 p-8 sm:p-10">
        <img
          src={harvestImage}
          alt={t('pages.market.title')}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-bg-dark/95 via-forest-deep/85 to-bg-dark/55"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/85 text-accent-lime ring-1 ring-accent-green/40 backdrop-blur-md">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold text-off-white sm:text-4xl">
              {t('pages.market.title')}
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-off-white/85">{t('pages.market.sourceNote')}</p>
        </div>
      </header>

      {loading ? (
        <LoadingState message={t('pages.market.loading')} />
      ) : (
        <div className="glass-panel space-y-4 rounded-2xl p-6">
          <AlertBanner variant="info" message={data?.message ?? t('pages.market.empty')} />
          <EmptyState message={t('pages.market.empty')} />
        </div>
      )}
    </div>
  )
}
