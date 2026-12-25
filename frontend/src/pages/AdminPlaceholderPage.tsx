import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AlertBanner, ComingSoonBadge } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { checkAdminAccess } from '../services/api'

export function AdminPlaceholderPage() {
  const { t } = useTranslation()
  const { session } = useAuth()
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const token = session?.access_token
    if (!token) return
    checkAdminAccess(token)
      .then(() => setStatusMsg(t('protected.adminVerified')))
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : t('common.error')))
  }, [session, t])

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="glass-panel space-y-5 rounded-2xl p-8">
        <ComingSoonBadge label={t('common.phaseLabel', { number: 6 })} />
        <h1 className="text-3xl font-extrabold text-off-white">{t('protected.adminTitle')}</h1>
        <p className="max-w-2xl text-base text-off-white/80">{t('protected.adminComing')}</p>
        {statusMsg && <AlertBanner variant="success" message={statusMsg} />}
        {errorMsg && <AlertBanner variant="error" message={errorMsg} />}
      </div>
    </section>
  )
}
