import { Link, Navigate, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { useAuth } from '../hooks/useAuth'
import type { UserRole } from '../types/auth'
import { AlertBanner, LoadingState } from './StatusUI'

export function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}) {
  const { user, profile, loading, isConfigured } = useAuth()
  const { t } = useTranslation()
  const location = useLocation()

  if (loading) {
    return <LoadingState message={t('common.loading')} />
  }

  if (!isConfigured) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16">
        <AlertBanner
          variant="info"
          title={t('common.notConfiguredTitle')}
          message={t('common.notConfiguredBody')}
        />
      </section>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return (
      <section className="mx-auto max-w-2xl space-y-4 px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-off-white">{t('protected.unauthorizedTitle')}</h1>
        <p className="text-off-white/80">
          {t('protected.unauthorizedBody', { role: t(`roles.${profile.role}`) })}
        </p>
        <Link
          to="/profile"
          className="inline-flex rounded-lg bg-accent-green px-5 py-2.5 text-sm font-semibold text-bg-dark hover:bg-accent-lime"
        >
          {t('protected.goToProfile')}
        </Link>
      </section>
    )
  }

  return <>{children}</>
}
