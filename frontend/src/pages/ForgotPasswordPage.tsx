import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { AlertBanner } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../services/supabase'

export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const { isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(t('auth.errors.invalidEmail'))
      return
    }
    if (!supabase) {
      setError(t('common.notConfiguredBody'))
      return
    }

    setSubmitting(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setSubmitting(false)

    if (resetError) {
      setError(resetError.message)
      return
    }

    setSuccess(t('auth.forgotSuccess'))
  }

  return (
    <section className="mx-auto max-w-md px-4 py-16">
      <div className="glass-panel rounded-2xl p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold text-off-white">{t('auth.forgotTitle')}</h1>
        <p className="mt-2 text-sm text-off-white/75">{t('auth.forgotSubtitle')}</p>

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
          <div className="mt-5">
            <AlertBanner variant="success" message={success} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-medium text-off-white/90">
              {t('auth.email')}
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full cursor-pointer rounded-xl bg-accent-green px-4 py-2.5 text-sm font-bold text-bg-dark transition-colors hover:bg-accent-lime disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t('common.loading') : t('auth.submitForgot')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-off-white/75">
          <Link to="/login" className="font-semibold text-accent-lime hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </section>
  )
}
