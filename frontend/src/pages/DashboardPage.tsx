import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CloudSun, Leaf, ShoppingBag, Sprout, TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { fetchDashboardSummary, type DashboardSummary } from '../services/api'

export function DashboardPage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const token = session?.access_token
    if (!token) return
    setLoading(true)
    fetchDashboardSummary(token)
      .then((res) => setData(res))
      .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
      .finally(() => setLoading(false))
  }, [session, t])

  if (loading) return <LoadingState message={t('pages.dashboard.loading')} />
  if (error || !data) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12">
        <AlertBanner variant="error" message={error ?? t('pages.dashboard.noData')} />
      </section>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.dashboard.title')}</h1>
          <p className="mt-1 text-sm text-off-white/75">
            {t('pages.dashboard.welcome', {
              name: data.profile.full_name || data.profile.email || '',
              role: t(`roles.${data.profile.role}`),
            })}
          </p>
        </div>
        <Link
          to="/profile"
          className="rounded-xl border border-off-white/20 px-4 py-2 text-sm font-semibold text-off-white hover:border-accent-lime"
        >
          {t('pages.dashboard.manageProfile')}
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/ai-tools/crop', label: t('pages.crop.title'), Icon: Sprout },
          { to: '/ai-tools/disease', label: t('pages.disease.title'), Icon: Leaf },
          { to: '/market-insights', label: t('pages.market.title'), Icon: TrendingUp },
          { to: '/weather', label: t('pages.weather.title'), Icon: CloudSun },
        ].map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            className="glass-panel glass-panel-hover flex items-center gap-3 rounded-2xl p-4 text-sm font-semibold text-off-white"
          >
            <Icon className="h-5 w-5 text-accent-lime" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-off-white/70">{t('pages.dashboard.stats.locations')}</p>
          <p className="mt-2 text-3xl font-extrabold text-accent-lime">{data.locations.length}</p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-off-white/70">{t('pages.dashboard.stats.crops')}</p>
          <p className="mt-2 text-3xl font-extrabold text-accent-lime">
            {data.crop_predictions.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-off-white/70">{t('pages.dashboard.stats.scans')}</p>
          <p className="mt-2 text-3xl font-extrabold text-accent-lime">
            {data.disease_scans.length}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs text-off-white/70">{t('pages.dashboard.stats.orders')}</p>
          <p className="mt-2 text-3xl font-extrabold text-accent-lime">{data.orders.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass-panel space-y-3 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-off-white">
            {t('pages.dashboard.recentPredictions')}
          </h2>
          {data.crop_predictions.length === 0 ? (
            <EmptyState message={t('pages.dashboard.noPredictions')} />
          ) : (
            <ul className="space-y-2 text-sm text-off-white/85">
              {data.crop_predictions.map((row, idx) => (
                <li
                  key={String(row.id ?? idx)}
                  className="rounded-xl border border-off-white/10 bg-bg-dark/50 px-4 py-2.5"
                >
                  {String(row.explanation ?? '')}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-panel space-y-3 rounded-2xl p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-off-white">
            <ShoppingBag className="h-5 w-5 text-accent-green" aria-hidden="true" />
            {t('pages.dashboard.recentListings')}
          </h2>
          {data.produce_listings.length === 0 ? (
            <EmptyState message={t('pages.dashboard.noListings')} />
          ) : (
            <ul className="space-y-2 text-sm text-off-white/85">
              {data.produce_listings.map((row, idx) => (
                <li
                  key={String(row.id ?? idx)}
                  className="flex justify-between rounded-xl border border-off-white/10 bg-bg-dark/50 px-4 py-2.5"
                >
                  <span>{String(row.crop_name ?? '')}</span>
                  <span className="text-accent-lime">₹{String(row.asking_price_inr ?? 0)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
