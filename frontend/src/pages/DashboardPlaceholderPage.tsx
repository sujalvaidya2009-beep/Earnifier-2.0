import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { ComingSoonBadge } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'

export function DashboardPlaceholderPage() {
  const { t } = useTranslation()
  const { profile } = useAuth()

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="glass-panel space-y-5 rounded-2xl p-8">
        <ComingSoonBadge label={t('common.phaseLabel', { number: 4 })} />
        <h1 className="text-3xl font-extrabold text-off-white">{t('protected.dashboardTitle')}</h1>
        <p className="max-w-2xl text-base text-off-white/80">{t('protected.dashboardComing')}</p>
        {profile && (
          <p className="text-sm text-accent-lime">
            {profile.full_name || profile.email} — {t(`roles.${profile.role}`)}
          </p>
        )}
        <div className="pt-2">
          <Link
            to="/profile"
            className="inline-flex rounded-xl bg-accent-green px-5 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime"
          >
            {t('protected.goToProfile')}
          </Link>
        </div>
      </div>
    </section>
  )
}
