import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Sparkles, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import harvestImage from '../assets/mandi-harvest.jpg'
import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { createProduceListing, draftProduceDescription, fetchProduce } from '../services/api'
import type { SupportedLanguage } from '../types/auth'

export function ProduceMarketplacePage() {
  const { t, i18n } = useTranslation()
  const { session } = useAuth()
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(true)

  const [cropName, setCropName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('quintal')
  const [price, setPrice] = useState('')
  const [stateVal, setStateVal] = useState('')
  const [district, setDistrict] = useState('')
  const [description, setDescription] = useState('')
  const [aiDraftUsed, setAiDraftUsed] = useState(false)
  const [approved, setApproved] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadListings = useCallback(() => {
    setLoading(true)
    fetchProduce({})
      .then((res) => {
        setItems(res.items)
        setConfigured(res.supabase_configured)
      })
      .catch((err) => setError(err instanceof Error ? err.message : t('common.error')))
      .finally(() => setLoading(false))
  }, [t])

  useEffect(() => {
    loadListings()
  }, [loadListings])

  const handleDraft = async () => {
    setError(null)
    if (!cropName || !quantity || !price || !stateVal || !district) {
      setError(t('pages.produce.draftMissingError'))
      return
    }
    try {
      const lang = (['en', 'hi', 'mr'].includes(i18n.language) ? i18n.language : 'en') as SupportedLanguage
      const res = await draftProduceDescription({
        crop_name: cropName,
        quantity: Number(quantity),
        unit,
        asking_price_inr: Number(price),
        state: stateVal,
        district,
        language: lang,
      })
      setDescription(res.draft_description)
      setAiDraftUsed(true)
      setApproved(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    }
  }

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMsg(null)
    if (!session?.access_token) {
      setError(t('pages.produce.loginError'))
      return
    }
    if (!approved) {
      setError(t('pages.produce.approvalError'))
      return
    }
    try {
      await createProduceListing(session.access_token, {
        crop_name: cropName,
        quantity: Number(quantity),
        unit,
        asking_price_inr: Number(price),
        state: stateVal,
        district,
        description,
        ai_draft_used: aiDraftUsed,
        farmer_approved: approved,
      })
      setMsg(t('pages.produce.publishedMsg'))
      setCropName('')
      setQuantity('')
      setPrice('')
      setDescription('')
      setApproved(false)
      setAiDraftUsed(false)
      loadListings()
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'))
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-3xl border border-off-white/15 p-8 sm:p-10">
        <img
          src={harvestImage}
          alt={t('pages.produce.title')}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-bg-dark/95 via-forest-deep/85 to-bg-dark/50"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl space-y-2.5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/85 text-accent-lime ring-1 ring-accent-green/40 backdrop-blur-md">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-3xl font-extrabold text-off-white sm:text-4xl">
              {t('pages.produce.title')}
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-off-white/85">{t('pages.produce.subtitle')}</p>
        </div>
      </header>

      <form onSubmit={handlePublish} className="glass-panel grid gap-4 rounded-2xl p-6 sm:grid-cols-2">
        <h2 className="sm:col-span-2 text-lg font-bold text-off-white">
          {t('pages.produce.listTitle')}
        </h2>
        <input
          required
          placeholder={t('pages.produce.cropPlaceholder')}
          value={cropName}
          onChange={(e) => setCropName(e.target.value)}
          className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
        />
        <div className="flex gap-2">
          <input
            required
            type="number"
            min="0.1"
            step="any"
            placeholder={t('pages.produce.qtyPlaceholder')}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="rounded-xl border border-off-white/20 bg-bg-dark px-3 py-2.5 text-sm text-off-white"
          >
            {(['quintal', 'kg', 'ton', 'crate', 'bag'] as const).map((u) => (
              <option key={u} value={u}>
                {t(`pages.produce.units.${u}`)}
              </option>
            ))}
          </select>
        </div>
        <input
          required
          type="number"
          min="1"
          step="any"
          placeholder={t('pages.produce.pricePlaceholder')}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
        />
        <div className="flex gap-2">
          <input
            required
            placeholder={t('pages.produce.statePlaceholder')}
            value={stateVal}
            onChange={(e) => setStateVal(e.target.value)}
            className="w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
          <input
            required
            placeholder={t('pages.produce.districtPlaceholder')}
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </div>

        <div className="sm:col-span-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium text-off-white/90">
              {t('pages.produce.descLabel')}
            </label>
            <button
              type="button"
              onClick={() => void handleDraft()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-accent-lime/40 px-3 py-1 text-xs font-semibold text-accent-lime hover:bg-emerald-dark"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('pages.produce.draftBtn')}
            </button>
          </div>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
          />
        </div>

        <label className="sm:col-span-2 flex items-center gap-2 text-sm text-off-white/85">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
            className="h-4 w-4 accent-accent-green"
          />
          {t('pages.produce.approvalLabel')}
        </label>

        {error && <div className="sm:col-span-2"><AlertBanner variant="error" message={error} /></div>}
        {msg && <div className="sm:col-span-2"><AlertBanner variant="success" message={msg} /></div>}

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime"
          >
            {t('pages.produce.publishBtn')}
          </button>
        </div>
      </form>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-off-white">{t('pages.produce.availableTitle')}</h2>
        {!configured && <AlertBanner variant="info" message={t('pages.produce.connectNotice')} />}
        {loading ? (
          <LoadingState message={t('pages.produce.loading')} />
        ) : items.length === 0 ? (
          <EmptyState message={t('pages.produce.empty')} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article key={String(item.id)} className="glass-panel rounded-2xl p-5 space-y-2">
                <h3 className="text-lg font-bold text-off-white">{String(item.crop_name)}</h3>
                <p className="text-sm font-semibold text-accent-lime">
                  ₹{String(item.asking_price_inr)} / {String(item.unit)} ·{' '}
                  {t('pages.produce.qtyTag', { qty: String(item.quantity) })}
                </p>
                <p className="text-xs text-off-white/70">
                  {String(item.district)}, {String(item.state)}
                </p>
                <p className="text-sm text-off-white/80">{String(item.description ?? '')}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
