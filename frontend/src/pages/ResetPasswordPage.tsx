import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { AlertBanner } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../services/supabase'

export function ResetPasswordPage() {
  const { t } = useTranslation()
  const { isConfigured } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (password.length < 8) {
      setError(t('auth.errors.shortPassword'))
      return
    }
    if (password !== confirmPassword) {
      setError(t('auth.errors.passwordMismatch'))
      return
    }
    if (!supabase) {
      setError(t('common.notConfiguredBody'))
      return
    }

    setSubmitting(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setSubmitting(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    setSuccess(t('auth.resetSuccess'))
    setPassword('')
    setConfirmPassword('')
  }

  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-2xl p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold text-off-white">{t('auth.resetTitle')}</h1>
        <p className="mt-2 text-sm text-off-white/75">{t('auth.resetSubtitle')}</p>

        {!isConfigured && (
          <div className="mt-5">
            <AlertBanner
              variant="info"
              title={t('common.notConfiguredTitle')}
              message={t('common.notConfiguredBody')}
            />
          </div>
        )}
        {error && (
          <div className="mt-5">
            <AlertBanner variant="error" message={error} />
          </div>
        )}
        {success && (
          <div className="mt-5 space-y-3">
            <AlertBanner variant="success" message={success} />
            <Link
              to="/profile"
              className="block rounded-xl bg-accent-green px-4 py-2.5 text-center text-sm font-bold text-bg-dark hover:bg-accent-lime"
            >
              {t('protected.goToProfile')}
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="reset-password" className="block text-sm font-medium text-off-white/90">
              {t('auth.password')}
            </label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="reset-confirm" className="block text-sm font-medium text-off-white/90">
              {t('auth.confirmPassword')}
            </label>
            <input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full cursor-pointer rounded-xl bg-accent-green px-4 py-2.5 text-sm font-bold text-bg-dark transition-colors hover:bg-accent-lime disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('common.loading') : t('auth.submitReset')}
          </button>
        </form>
      </div>
    </section>
  )
}
