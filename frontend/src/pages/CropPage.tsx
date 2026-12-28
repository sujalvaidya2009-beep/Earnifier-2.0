import { useState, type FormEvent } from 'react'
import { Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { predictCrop, type CropPredictResponse } from '../services/api'
import { supabase } from '../services/supabase'

export function CropPage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [form, setForm] = useState({
    N: '90',
    P: '42',
    K: '43',
    temperature: '24',
    humidity: '80',
    ph: '6.5',
    rainfall: '200',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CropPredictResponse | null>(null)

  const fields = [
    { key: 'N', min: 0, max: 300, step: '1' },
    { key: 'P', min: 0, max: 300, step: '1' },
    { key: 'K', min: 0, max: 400, step: '1' },
    { key: 'temperature', min: -5, max: 60, step: '0.1' },
    { key: 'humidity', min: 0, max: 100, step: '0.1' },
    { key: 'ph', min: 0, max: 14, step: '0.1' },
    { key: 'rainfall', min: 0, max: 1500, step: '0.1' },
  ] as const

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    if (!session?.access_token) {
      setError(t('pages.crop.loginError'))
      return
    }
    setLoading(true)
    try {
      const payload = {
        N: Number(form.N),
        P: Number(form.P),
        K: Number(form.K),
        temperature: Number(form.temperature),
        humidity: Number(form.humidity),
        ph: Number(form.ph),
        rainfall: Number(form.rainfall),
      }
      const res = await predictCrop(session.access_token, payload)
      let isSaved = res.saved
      if (!isSaved && supabase && session.user?.id) {
        const { error: saveErr } = await supabase.from('crop_predictions').insert({
          user_id: session.user.id,
          nitrogen: payload.N,
          phosphorus: payload.P,
          potassium: payload.K,
          temperature: payload.temperature,
          humidity: payload.humidity,
          ph: payload.ph,
          rainfall: payload.rainfall,
          top_predictions: res.top_crops,
          model_version: res.model_version,
          explanation: res.top_crops[0]?.explanation ?? '',
        })
        if (!saveErr) isSaved = true
      }
      setResult({ ...res, saved: isSaved })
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
          <Sprout className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.crop.title')}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-green/20 px-3 py-1 text-xs font-semibold text-accent-lime ring-1 ring-accent-green/45">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-lime" aria-hidden="true" />
            {t('pages.crop.badge')} · Live
          </span>
        </div>
        <p className="text-sm text-off-white/75">{t('pages.crop.subtitle')}</p>
      </header>

      <form onSubmit={handleSubmit} className="glass-panel grid gap-4 rounded-2xl p-6 sm:grid-cols-2">
        {fields.map(({ key, min, max, step }) => (
          <div key={key}>
            <label htmlFor={`crop-${key}`} className="block text-sm font-medium text-off-white/90">
              {t(`pages.crop.fields.${key}`)}
            </label>
            <input
              id={`crop-${key}`}
              type="number"
              required
              min={min}
              max={max}
              step={step}
              value={form[key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            />
          </div>
        ))}
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
          >
            {loading ? t('pages.crop.loading') : t('pages.crop.submit')}
          </button>
        </div>
      </form>

      {error && <AlertBanner variant="error" message={error} />}

      {result && (
        <section className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {result.top_crops.map((item, idx) => (
              <article key={item.crop} className="glass-panel rounded-2xl p-5">
                <p className="text-xs font-semibold text-accent-lime">
                  {t('pages.crop.rank', { rank: idx + 1 })}
                </p>
                <h2 className="mt-1 text-xl font-bold capitalize text-off-white">{item.crop}</h2>
                <p className="mt-1 text-sm font-semibold text-accent-green">
                  {t('pages.crop.score', { value: (item.score * 100).toFixed(1) })}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-off-white/75">{item.explanation}</p>
              </article>
            ))}
          </div>
          <AlertBanner variant="info" message={result.disclaimer} />
        </section>
      )}
    </div>
  )
}
