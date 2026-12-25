import { useCallback, useEffect, useState } from 'react'
import { Shield } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { adminListOrders, adminListSuppliers, adminSetSupplierApproval } from '../services/api'

export function AdminPage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const token = session?.access_token ?? ''
  const [suppliers, setSuppliers] = useState<Record<string, unknown>[]>([])
  const [orders, setOrders] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAll = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const [sup, ord] = await Promise.all([adminListSuppliers(token), adminListOrders(token)])
      setSuppliers(sup)
      setOrders(ord)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const toggleApproval = async (id: string, nextVal: boolean) => {
    try {
      await adminSetSupplierApproval(token, id, nextVal)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex items-center gap-3">
        <Shield className="h-7 w-7 text-accent-lime" aria-hidden="true" />
        <h1 className="text-3xl font-extrabold text-off-white">{t('pages.admin.title')}</h1>
      </header>

      {error && <AlertBanner variant="error" message={error} />}
      {loading ? (
        <LoadingState message={t('pages.admin.loading')} />
      ) : (
        <div className="space-y-8">
          <section className="glass-panel space-y-4 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-off-white">{t('pages.admin.suppliersTitle')}</h2>
            {suppliers.length === 0 ? (
              <EmptyState message={t('pages.admin.noSuppliers')} />
            ) : (
              <div className="space-y-3">
                {suppliers.map((s) => (
                  <div
                    key={String(s.id)}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-off-white/12 bg-bg-dark/60 px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-off-white">{String(s.business_name)}</p>
                      <p className="text-xs text-off-white/70">
                        {String(s.district)}, {String(s.state)} ·{' '}
                        {s.is_approved ? t('pages.admin.approved') : t('pages.admin.pending')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleApproval(String(s.id), !s.is_approved)}
                      className="cursor-pointer rounded-lg bg-accent-green px-3.5 py-1.5 text-xs font-bold text-bg-dark hover:bg-accent-lime"
                    >
                      {s.is_approved ? t('pages.admin.revoke') : t('pages.admin.approve')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="glass-panel space-y-4 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-off-white">{t('pages.admin.ordersTitle')}</h2>
            {orders.length === 0 ? (
              <EmptyState message={t('pages.admin.noOrders')} />
            ) : (
              <div className="space-y-2 text-sm">
                {orders.map((o) => (
                  <div
                    key={String(o.id)}
                    className="flex flex-wrap justify-between gap-2 rounded-xl border border-off-white/12 bg-bg-dark/60 px-4 py-3"
                  >
                    <span className="font-medium text-off-white">
                      {String(o.order_type)} · {String(o.status)} ({t('pages.admin.codTag')})
                    </span>
                    <span className="font-bold text-accent-lime">₹{String(o.total_inr)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
