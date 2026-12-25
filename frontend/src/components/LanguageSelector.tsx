import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { setAppLanguage } from '../i18n'
import type { SupportedLanguage } from '../types/auth'

const LANGUAGE_OPTIONS: { code: SupportedLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
]

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { i18n, t } = useTranslation()
  const activeLang = (['en', 'hi', 'mr'].includes(i18n.language)
    ? i18n.language
    : 'en') as SupportedLanguage

  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-off-white/15 bg-forest-deep/70 px-2.5 py-1.5 text-xs font-medium text-off-white hover:border-accent-green/60">
      <Globe className="h-3.5 w-3.5 text-accent-lime" aria-hidden="true" />
      <span className="sr-only">{t('common.language')}</span>
      <select
        aria-label={t('common.language')}
        value={activeLang}
        onChange={(e) => {
          void setAppLanguage(e.target.value as SupportedLanguage)
        }}
        className={`cursor-pointer bg-transparent text-off-white focus:outline-none ${compact ? 'text-xs' : 'text-sm'}`}
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code} className="bg-forest-deep text-off-white">
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  )
}
