import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { AlertBanner } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../services/supabase'
import type { PublicRole } from '../types/auth'

const PUBLIC_ROLES: PublicRole[] = ['farmer', 'buyer', 'supplier']

export function SignupPage() {
  const { t, i18n } = useTranslation()
  const { isConfigured } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<PublicRole>('farmer')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const cleanName = fullName.trim()
    const cleanEmail = email.trim()

    if (!cleanName) {
      setError(t('auth.errors.missingName'))
      return
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(t('auth.errors.invalidEmail'))
      return
    }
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
    const { error: authError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          role,
          preferred_language: ['en', 'hi', 'mr'].includes(i18n.language) ? i18n.language : 'en',
        },
      },
    })
    setSubmitting(false)

    if (authError) {
      setError(authError.message)
      return
    }

    setSuccess(t('auth.signupSuccess'))
    setPassword('')
    setConfirmPassword('')
  }

  return (
    <section className="mx-auto max-w-md px-4 py-14">
      <div className="glass-panel rounded-2xl p-7 sm:p-8">
        <h1 className="text-2xl font-extrabold text-off-white">{t('auth.signupTitle')}</h1>
        <p className="mt-2 text-sm text-off-white/75">{t('auth.signupSubtitle')}</p>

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
            <label htmlFor="signup-name" className="block text-sm font-medium text-off-white/90">
              {t('auth.fullName')}
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              maxLength={120}
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t('auth.fullNamePlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-medium text-off-white/90">
              {t('auth.email')}
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-role" className="block text-sm font-medium text-off-white/90">
              {t('auth.role')}
            </label>
            <select
              id="signup-role"
              value={role}
              onChange={(e) => setRole(e.target.value as PublicRole)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            >
              {PUBLIC_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`roles.${r}`)}
                </option>
              ))}
            </select>
            {role === 'supplier' && (
              <p className="mt-1.5 text-xs text-accent-lime/90">{t('auth.supplierNote')}</p>
            )}
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-sm font-medium text-off-white/90">
              {t('auth.password')}
            </label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-sm font-medium text-off-white/90">
              {t('auth.confirmPassword')}
            </label>
            <input
              id="signup-confirm"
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
            {submitting ? t('common.loading') : t('auth.submitSignup')}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-off-white/75">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-semibold text-accent-lime hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </section>
  )
}
