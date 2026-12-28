import { useEffect, useState } from 'react'
import { AlertTriangle, BarChart3, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import harvestImage from '../assets/mandi-harvest.jpg'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import {
  fetchMarketInsights,
  type MarketInsightsResponse,
} from '../services/api'

function formatInr(value: number): string {
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

export function MarketInsightsPage() {
  const { t } = useTranslation()
  const [stateFilter, setStateFilter] = useState('')
  const [commodityFilter, setCommodityFilter] = useState('Onion')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [sort, setSort] = useState<'modal_desc' | 'modal_asc' | 'market'>('modal_desc')
  const [hideOutliers, setHideOutliers] = useState(true)

  const [data, setData] = useState<MarketInsightsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Gentle debounce for search input
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchQuery(searchInput.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    fetchMarketInsights({
      state: stateFilter,
      commodity: commodityFilter,
      search: searchQuery,
      sort,
      hide_outliers: hideOutliers,
      limit: 60,
    })
      .then((res) => {
        if (!active) return
        setData(res)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : t('common.error'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [stateFilter, commodityFilter, searchQuery, sort, hideOutliers, t])

  const stats = data?.stats
  const comparison = data?.comparison ?? []
  const rows = data?.series ?? []
  const statesList = data?.filters?.states ?? []
  const commoditiesList = data?.filters?.commodities ?? []

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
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
        <div className="relative max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/85 text-accent-lime ring-1 ring-accent-green/40 backdrop-blur-md">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold text-off-white sm:text-4xl">
              {t('pages.market.title')}
            </h1>
            {data?.last_updated && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-green/20 px-3 py-1 text-xs font-semibold text-accent-lime ring-1 ring-accent-green/45">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-lime" aria-hidden="true" />
                {t('pages.market.liveBadge', { date: data.last_updated })}
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed text-off-white/85">{t('pages.market.sourceNote')}</p>
        </div>
      </header>

      {data?.message && <AlertBanner variant="info" message={data.message} />}
      {error && <AlertBanner variant="error" message={error} />}

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-xs text-off-white/70">{t('pages.market.stats.quotes')}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-accent-lime">
              {stats.total_rows.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-xs text-off-white/70">{t('pages.market.stats.states')}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-accent-lime">
              {stats.states_count.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-xs text-off-white/70">{t('pages.market.stats.markets')}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-accent-lime">
              {stats.markets_count.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="glass-panel rounded-2xl p-5">
            <p className="text-xs text-off-white/70">{t('pages.market.stats.commodities')}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-accent-lime">
              {stats.commodities_count.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      )}

      <section className="glass-panel space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            aria-label={t('pages.market.filters.allStates')}
            className="rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
          >
            <option value="">{t('pages.market.filters.allStates')}</option>
            {statesList.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            aria-label={t('pages.market.filters.allCommodities')}
            className="rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
          >
            <option value="">{t('pages.market.filters.allCommodities')}</option>
            {commoditiesList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-off-white/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('pages.market.filters.searchPlaceholder')}
              aria-label={t('pages.market.filters.searchPlaceholder')}
              className="w-full rounded-xl border border-off-white/20 bg-bg-dark/80 py-2.5 pl-9 pr-3.5 text-sm text-off-white placeholder:text-off-white/45 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'modal_desc' | 'modal_asc' | 'market')}
            aria-label={t('pages.market.filters.sortHigh')}
            className="rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
          >
            <option value="modal_desc">{t('pages.market.filters.sortHigh')}</option>
            <option value="modal_asc">{t('pages.market.filters.sortLow')}</option>
            <option value="market">{t('pages.market.filters.sortMarket')}</option>
          </select>
        </div>

        {stats && stats.outliers_flagged > 0 && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-off-white/80">
            <input
              type="checkbox"
              checked={hideOutliers}
              onChange={(e) => setHideOutliers(e.target.checked)}
              className="h-4 w-4 accent-accent-green"
            />
            {t('pages.market.filters.hideOutliers', { count: stats.outliers_flagged })}
          </label>
        )}
      </section>

      {loading ? (
        <LoadingState message={t('pages.market.loading')} />
      ) : !data?.data_ready ? (
        <div className="glass-panel rounded-2xl p-6">
          <EmptyState message={t('pages.market.empty')} />
        </div>
      ) : rows.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6">
          <EmptyState message={t('pages.market.empty')} />
        </div>
      ) : (
        <div className="space-y-6">
          {comparison.length > 0 && (
            <section className="glass-panel space-y-4 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-off-white">
                  {t('pages.market.chartTitle')}
                </h2>
                {commodityFilter && (
                  <span className="rounded-full bg-emerald-dark/80 px-3 py-1 text-xs font-semibold text-accent-lime ring-1 ring-accent-green/35">
                    {commodityFilter}
                    {stateFilter ? ` · ${stateFilter}` : ''}
                  </span>
                )}
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={comparison}
                    margin={{ top: 10, right: 16, left: 0, bottom: 56 }}
                  >
                    <CartesianGrid stroke="rgba(245,247,242,0.08)" strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: 'rgba(245,247,242,0.72)', fontSize: 11 }}
                      angle={-32}
                      textAnchor="end"
                      interval={0}
                      height={70}
                    />
                    <YAxis tick={{ fill: 'rgba(245,247,242,0.72)', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0B1F17',
                        borderColor: 'rgba(163,230,53,0.35)',
                        borderRadius: '12px',
                        color: '#F5F7F2',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: '#F5F7F2' }} />
                    <Bar
                      dataKey="min_price"
                      name={t('pages.market.chartLegend.min')}
                      fill="#123D2B"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="modal_price"
                      name={t('pages.market.chartLegend.modal')}
                      fill="#22C55E"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="max_price"
                      name={t('pages.market.chartLegend.max')}
                      fill="#A3E635"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <section className="glass-panel overflow-hidden rounded-2xl">
            <div className="border-b border-off-white/10 px-5 py-4">
              <h2 className="text-lg font-bold text-off-white">
                {t('pages.market.table.title', {
                  shown: rows.length,
                  total: (stats?.filtered_count ?? rows.length).toLocaleString('en-IN'),
                })}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-off-white/10 text-left text-sm">
                <thead className="bg-bg-dark/60 text-xs uppercase tracking-wide text-off-white/70">
                  <tr>
                    <th className="px-4 py-3">{t('pages.market.table.state')}</th>
                    <th className="px-4 py-3">{t('pages.market.table.district')}</th>
                    <th className="px-4 py-3">{t('pages.market.table.market')}</th>
                    <th className="px-4 py-3">{t('pages.market.table.commodity')}</th>
                    <th className="px-4 py-3 text-right">{t('pages.market.table.min')}</th>
                    <th className="px-4 py-3 text-right">{t('pages.market.table.modal')}</th>
                    <th className="px-4 py-3 text-right">{t('pages.market.table.max')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-off-white/8 text-off-white/90">
                  {rows.map((row, idx) => (
                    <tr
                      key={`${row.market}-${row.commodity}-${row.variety}-${idx}`}
                      className="transition-colors hover:bg-emerald-dark/30"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-off-white/75">
                        {row.state}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-off-white/80">
                        {row.district}
                      </td>
                      <td className="px-4 py-3 font-medium text-off-white">{row.market}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-off-white">{row.commodity}</span>
                        {row.variety && (
                          <span className="block text-xs text-off-white/60">
                            {row.variety} · {row.grade}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-off-white/80">
                        ₹{formatInr(row.min_price)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-accent-lime">
                        ₹{formatInr(row.modal_price)}
                        {row.outlier && (
                          <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {t('pages.market.table.checkUnit')}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-off-white/80">
                        ₹{formatInr(row.max_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
