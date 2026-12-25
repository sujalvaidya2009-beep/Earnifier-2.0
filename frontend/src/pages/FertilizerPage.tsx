import { useState, type FormEvent } from 'react'
import { FlaskConical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, ComingSoonBadge } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { predictFertilizer } from '../services/api'

export function FertilizerPage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [inputs, setInputs] = useState({
    Nitrogen: '40',
    Phosphorous: '20',
    Potassium: '10',
    Moisture: '45',
    'Soil Type': 'Loamy',
    'Crop Type': 'Wheat',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    if (!session?.access_token) {
      setError(t('pages.fertilizer.loginError'))
      return
    }
    setLoading(true)
    try {
      const res = await predictFertilizer(session.access_token, {
        Nitrogen: Number(inputs.Nitrogen),
        Phosphorous: Number(inputs.Phosphorous),
        Potassium: Number(inputs.Potassium),
        Moisture: Number(inputs.Moisture),
        'Soil Type': inputs['Soil Type'],
        'Crop Type': inputs['Crop Type'],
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
          <FlaskConical className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.fertilizer.title')}</h1>
          <ComingSoonBadge label={t('pages.fertilizer.badge')} />
        </div>
        <p className="text-sm text-off-white/75">{t('pages.fertilizer.subtitle')}</p>
      </header>

      <form onSubmit={handleSubmit} className="glass-panel grid gap-4 rounded-2xl p-6 sm:grid-cols-2">
        {Object.entries(inputs).map(([key, val]) => (
          <label key={key} className="text-sm font-medium text-off-white/90">
            {t(`pages.fertilizer.fields.${key}`)}
            <input
              value={val}
              onChange={(e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }))}
              required
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white"
            />
          </label>
        ))}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
          >
            {loading ? t('pages.fertilizer.loading') : t('pages.fertilizer.submit')}
          </button>
        </div>
      </form>

      {error && <AlertBanner variant="error" message={error} />}
      {result && (
        <div className="glass-panel space-y-3 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-accent-lime">
            {String(result.recommended_category)}
          </h2>
          <p className="text-sm text-off-white/85">{String(result.reason)}</p>
          <AlertBanner variant="info" message={String(result.disclaimer)} />
        </div>
      )}
    </div>
  )
}
