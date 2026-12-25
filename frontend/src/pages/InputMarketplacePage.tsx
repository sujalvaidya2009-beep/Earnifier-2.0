import { useEffect, useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import inputsImage from '../assets/farm-inputs.jpg'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { fetchProducts } from '../services/api'

const CATEGORIES = ['', 'seeds', 'fertilizers', 'equipment', 'irrigation', 'organic', 'tools'] as const

export function InputMarketplacePage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('newest')
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [configured, setConfigured] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchProducts({ search, category, sort })
      .then((res) => {
        setItems(res.items)
        setConfigured(res.supabase_configured)
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
      .finally(() => setLoading(false))
  }, [search, category, sort, t])

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-3xl border border-off-white/15 p-8 sm:p-10">
        <img
          src={inputsImage}
          alt={t('pages.inputs.title')}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-bg-dark/95 via-forest-deep/85 to-bg-dark/55"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/85 text-accent-lime ring-1 ring-accent-green/40 backdrop-blur-md">
              <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold text-off-white sm:text-4xl">
              {t('pages.inputs.title')}
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-off-white/85">{t('pages.inputs.subtitle')}</p>
        </div>
      </header>

      <div className="glass-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('pages.inputs.searchPlaceholder')}
          aria-label={t('pages.inputs.searchPlaceholder')}
          className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2 text-sm text-off-white"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label={t('pages.inputs.allCategories')}
          className="rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2 text-sm text-off-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c || 'all'} value={c}>
              {c ? t(`pages.inputs.categories.${c}`) : t('pages.inputs.allCategories')}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label={t('pages.inputs.sort.newest')}
          className="rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2 text-sm text-off-white"
        >
          <option value="newest">{t('pages.inputs.sort.newest')}</option>
          <option value="price_asc">{t('pages.inputs.sort.price_asc')}</option>
          <option value="price_desc">{t('pages.inputs.sort.price_desc')}</option>
        </select>
      </div>

      {!configured && <AlertBanner variant="info" message={t('pages.inputs.connectNotice')} />}
      {error && <AlertBanner variant="error" message={error} />}
      {loading ? (
        <LoadingState message={t('pages.inputs.loading')} />
      ) : items.length === 0 ? (
        <EmptyState message={t('pages.inputs.empty')} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <article key={String(p.id)} className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs font-semibold uppercase text-accent-lime">
                {t(`pages.inputs.categories.${String(p.category)}`)}
              </p>
              <h2 className="text-lg font-bold text-off-white">{String(p.name)}</h2>
              <p className="text-sm text-off-white/75">{String(p.description ?? '')}</p>
              <p className="text-lg font-extrabold text-accent-green">
                ₹{String(p.price_inr)} / {String(p.unit)}
              </p>
              <p className="text-xs text-off-white/60">
                {t('pages.inputs.stock', { count: Number(p.stock_qty ?? 0) })}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
