import { useState, type FormEvent } from 'react'
import { Leaf, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AlertBanner, ComingSoonBadge } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { scanDiseaseLeaf, type DiseaseScanResponse } from '../services/api'

export function DiseasePage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DiseaseScanResponse | null>(null)

  const handleFileChange = (f: File | null) => {
    setFile(f)
    setResult(null)
    setError(null)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(f ? URL.createObjectURL(f) : null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) {
      setError(t('pages.disease.missingFile'))
      return
    }
    if (!session?.access_token) {
      setError(t('pages.disease.loginError'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await scanDiseaseLeaf(session.access_token, file)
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
          <Leaf className="h-7 w-7 text-accent-lime" aria-hidden="true" />
          <h1 className="text-3xl font-extrabold text-off-white">{t('pages.disease.title')}</h1>
          <ComingSoonBadge label={t('pages.disease.badge')} />
        </div>
        <p className="text-sm text-off-white/75">{t('pages.disease.subtitle')}</p>
      </header>

      <form onSubmit={handleSubmit} className="glass-panel space-y-5 rounded-2xl p-6">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-off-white/25 bg-bg-dark/50 px-6 py-10 text-center hover:border-accent-lime/60">
          <Upload className="h-8 w-8 text-accent-lime" aria-hidden="true" />
          <span className="mt-3 text-sm font-semibold text-off-white">
            {file ? file.name : t('pages.disease.dropPrompt')}
          </span>
          <span className="mt-1 text-xs text-off-white/60">{t('pages.disease.dropHint')}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>

        {preview && (
          <img
            src={preview}
            alt={t('pages.disease.previewAlt')}
            className="max-h-72 rounded-xl border border-off-white/15 object-contain"
          />
        )}

        <button
          type="submit"
          disabled={loading || !file}
          className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
        >
          {loading ? t('pages.disease.loading') : t('pages.disease.submit')}
        </button>
      </form>

      {error && <AlertBanner variant="error" message={error} />}

      {result && (
        <div className="glass-panel space-y-3 rounded-2xl p-6">
          <h2 className="text-lg font-bold text-off-white">
            {t('pages.disease.resultTitle', { status: result.status })}
          </h2>
          <p className="text-sm text-off-white/85">{result.message}</p>
          {(result.sharpness_score > 0 || result.plant_color_ratio > 0) && (
            <p className="text-xs text-off-white/65">
              {t('pages.disease.metrics', {
                sharpness: result.sharpness_score,
                ratio: (result.plant_color_ratio * 100).toFixed(1),
              })}
            </p>
          )}
          <AlertBanner variant="info" message={result.rejection_warning} />
        </div>
      )}
    </div>
  )
}
