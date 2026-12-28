import { Link } from 'react-router'
import { Sprout } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function Footer() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="relative overflow-hidden border-t border-off-white/10 bg-gradient-to-b from-forest-deep/85 to-bg-dark">
      <div
        className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[640px] -translate-x-1/2 rounded-full bg-accent-green/12 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-dark text-accent-lime">
                <Sprout className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base font-bold text-off-white">{t('brand.name')}</span>
            </div>
            <p className="text-xs font-semibold text-accent-lime">{t('brand.tagline')}</p>
            <p className="max-w-sm text-sm leading-relaxed text-off-white/75">{t('footer.desc')}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-off-white">{t('footer.linksTitle')}</h3>
            <ul className="mt-3 space-y-2 text-sm text-off-white/75">
              <li>
                <Link to="/home" className="hover:text-accent-lime">
                  {t('nav.home')}
                </Link>
              </li>
              <li>
                <Link to="/ai-tools" className="hover:text-accent-lime">
                  {t('nav.aiTools')}
                </Link>
              </li>
              <li>
                <Link to="/marketplace/inputs" className="hover:text-accent-lime">
                  {t('nav.marketplace')}
                </Link>
              </li>
              <li>
                <Link to="/marketplace/produce" className="hover:text-accent-lime">
                  {t('nav.produce')}
                </Link>
              </li>
              <li>
                <Link to="/suppliers" className="hover:text-accent-lime">
                  {t('nav.suppliers')}
                </Link>
              </li>
              <li>
                <Link to="/market-insights" className="hover:text-accent-lime">
                  {t('nav.marketInsights')}
                </Link>
              </li>
              <li>
                <Link to="/weather" className="hover:text-accent-lime">
                  {t('nav.weather')}
                </Link>
              </li>
              <li>
                <Link to="/assistant" className="hover:text-accent-lime">
                  {t('nav.assistant')}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-accent-lime">
                  {t('nav.howItWorks')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-accent-lime">
                  {t('nav.about')}
                </Link>
              </li>
              <li>
                <Link to="/signup" className="hover:text-accent-lime">
                  {t('nav.signup')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm text-off-white/70">
            <p>{t('footer.legalNote')}</p>
          </div>
        </div>

        <div className="mt-10 border-t border-off-white/10 pt-6 text-xs text-off-white/60">
          {t('footer.copyright', { year })}
        </div>
      </div>
    </footer>
  )
}
