import { useEffect, useState } from 'react'
import { ShieldCheck, Store } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { fetchSuppliers } from '../services/api'

export function SuppliersPage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [district, setDistrict] = useState('')
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetchSuppliers({ search, district })
      .then((res) => {
        setItems(res.items)
        setConfigured(res.supabase_configured)
      })
      .finally(() => setLoading(false))
  }, [search, district])

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <Store className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.suppliers.title')}</h1>
        </div>
        <p className="flex items-center gap-2 text-sm text-off-white/75">
          <ShieldCheck className="h-4 w-4 text-accent-green" aria-hidden="true" />
          {t('pages.suppliers.subtitle')}
        </p>
      </header>

      <div className="glass-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('pages.suppliers.searchPlaceholder')}
          className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2 text-sm text-off-white"
        />
        <input
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder={t('pages.suppliers.districtPlaceholder')}
          className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2 text-sm text-off-white"
        />
      </div>

      {!configured && <AlertBanner variant="info" message={t('pages.suppliers.connectNotice')} />}
      {loading ? (
        <LoadingState message={t('pages.suppliers.loading')} />
      ) : items.length === 0 ? (
        <EmptyState message={t('pages.suppliers.empty')} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((sup) => (
            <article key={String(sup.id)} className="glass-panel rounded-2xl p-5 space-y-2">
              <h2 className="text-lg font-bold text-off-white">{String(sup.business_name)}</h2>
              <p className="text-xs font-medium text-accent-lime">
                {String(sup.district)}, {String(sup.state)}
              </p>
              <p className="text-sm text-off-white/75">{String(sup.description ?? '')}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
