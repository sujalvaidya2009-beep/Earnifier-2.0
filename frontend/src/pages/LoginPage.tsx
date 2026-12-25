import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import heroImage from '../assets/hero-farmland.jpg'
import { LanguageSelector } from '../components/LanguageSelector'
import { AlertBanner } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../services/supabase'

export function LoginPage() {
  const { t } = useTranslation()
  const { isConfigured } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/home'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError(t('auth.errors.invalidEmail'))
      return
    }
    if (password.length < 8) {
      setError(t('auth.errors.shortPassword'))
      return
    }
    if (!supabase) {
      setError(t('common.notConfiguredBody'))
      return
    }

    setSubmitting(true)
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    setSubmitting(false)

    if (authError) {
      setError(authError.message)
      return
    }

    navigate(redirectTo, { replace: true })
  }

  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6 lg:px-8">
      <img
        src={heroImage}
        alt={t('home.heroImageAlt')}
        className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="absolute inset-0 bg-gradient-to-br from-bg-dark/95 via-forest-deep/85 to-bg-dark/75"
        aria-hidden="true"
      />
      <div
        className="animate-orb-float pointer-events-none absolute -left-24 top-16 h-80 w-80 rounded-full bg-accent-green/20 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-off-white/15 bg-forest-deep/70 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl lg:grid-cols-12">
        {/* Left Editorial Brand Panel */}
        <div className="relative flex flex-col justify-between gap-8 border-b border-off-white/10 p-8 sm:p-10 lg:col-span-6 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-dark text-accent-lime ring-1 ring-accent-green/40">
                <Sprout className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-bold text-off-white">{t('brand.name')}</p>
                <p className="text-xs font-medium text-accent-lime">{t('brand.tagline')}</p>
              </div>
            </div>
            <LanguageSelector compact />
          </div>

          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-lime/35 bg-bg-dark/60 px-3.5 py-1 text-xs font-semibold text-accent-lime">
              {t('home.heroEyebrow')}
            </span>
            <h2 className="bg-gradient-to-br from-off-white via-off-white to-accent-lime bg-clip-text text-3xl font-extrabold leading-tight text-transparent sm:text-4xl">
              {t('home.heroTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-off-white/80">
              {t('home.heroSubtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-off-white/75">
            <span className="rounded-full border border-off-white/15 bg-bg-dark/55 px-3 py-1">
              English · हिन्दी · मराठी
            </span>
            <span className="rounded-full border border-off-white/15 bg-bg-dark/55 px-3 py-1">
              {t('home.whyUs.cod.title')}
            </span>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="bg-bg-dark/70 p-8 sm:p-10 lg:col-span-6">
          <h1 className="text-2xl font-extrabold text-off-white sm:text-3xl">
            {t('auth.loginTitle')}
          </h1>
          <p className="mt-2 text-sm text-off-white/75">{t('auth.loginSubtitle')}</p>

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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-off-white/90">
                {t('auth.email')}
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-forest-deep/65 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-off-white/90"
                >
                  {t('auth.password')}
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-accent-lime hover:underline"
                >
                  {t('auth.forgotLink')}
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-forest-deep/65 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="btn-glow-shimmer flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent-green px-4 py-3 text-sm font-bold text-bg-dark transition-colors hover:bg-accent-lime disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t('common.loading') : t('auth.submitLogin')}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-off-white/75">
            {t('auth.noAccount')}{' '}
            <Link to="/signup" className="font-semibold text-accent-lime hover:underline">
              {t('nav.signup')}
            </Link>
          </p>

          <div className="mt-5 border-t border-off-white/10 pt-4 text-center">
            <Link
              to="/home"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-off-white/65 transition-colors hover:text-accent-lime"
            >
              {t('nav.home')} →
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
