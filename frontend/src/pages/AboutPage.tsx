import { CheckCircle2, ShoppingBag, Sprout, Store } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import aboutSoil from '../assets/about-soil.jpg'

export function AboutPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-lime">
            {t('about.eyebrow')}
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-off-white sm:text-5xl">
            {t('about.title')}
          </h1>
          <h2 className="text-lg font-bold text-accent-green">{t('about.storyTitle')}</h2>
          <p className="text-base leading-relaxed text-off-white/80">{t('about.storyBody')}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-off-white/15 bg-forest-deep">
          <img
            src={aboutSoil}
            alt={t('about.imageAlt')}
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-bold text-off-white sm:text-3xl">{t('about.whoTitle')}</h2>
        <div className="grid gap-5 md:grid-cols-3">
          <article className="glass-panel rounded-2xl p-6">
            <Sprout className="h-6 w-6 text-accent-lime" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-bold text-off-white">{t('roles.farmer')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-off-white/75">
              {t('about.roles.farmerDesc')}
            </p>
          </article>
          <article className="glass-panel rounded-2xl p-6">
            <ShoppingBag className="h-6 w-6 text-accent-lime" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-bold text-off-white">{t('roles.buyer')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-off-white/75">
              {t('about.roles.buyerDesc')}
            </p>
          </article>
          <article className="glass-panel rounded-2xl p-6">
            <Store className="h-6 w-6 text-accent-lime" aria-hidden="true" />
            <h3 className="mt-4 text-lg font-bold text-off-white">{t('roles.supplier')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-off-white/75">
              {t('about.roles.supplierDesc')}
            </p>
          </article>
        </div>
      </section>

      <section className="glass-panel rounded-2xl p-8">
        <h2 className="text-2xl font-bold text-off-white">{t('about.principlesTitle')}</h2>
        <ul className="mt-5 space-y-3 text-sm text-off-white/85 sm:text-base">
          {(['p1', 'p2', 'p3'] as const).map((key) => (
            <li key={key} className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-green" aria-hidden="true" />
              <span>{t(`about.principles.${key}`)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
