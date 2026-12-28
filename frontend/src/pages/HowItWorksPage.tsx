import { useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CloudSun,
  MessageSquareText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  UserPlus,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import heroImage from '../assets/hero-farmland.jpg'
import aboutSoil from '../assets/about-soil.jpg'
import cropImage from '../assets/crop-analysis.jpg'
import leafImage from '../assets/leaf-inspection.jpg'
import inputsImage from '../assets/farm-inputs.jpg'
import { Reveal } from '../components/Reveal'

type RoleKey = 'farmer' | 'buyer' | 'supplier' | 'admin'

export function HowItWorksPage() {
  const { t } = useTranslation()
  const [activeRole, setActiveRole] = useState<RoleKey>('farmer')

  const steps = [
    { key: 's1', num: '01', Icon: UserPlus, img: aboutSoil, to: '/signup' },
    { key: 's2', num: '02', Icon: CloudSun, img: heroImage, to: '/assistant' },
    { key: 's3', num: '03', Icon: Sparkles, img: leafImage, to: '/ai-tools' },
    { key: 's4', num: '04', Icon: ShoppingBag, img: inputsImage, to: '/marketplace/inputs' },
  ] as const

  const roles: { key: RoleKey; Icon: typeof Sprout }[] = [
    { key: 'farmer', Icon: Sprout },
    { key: 'buyer', Icon: ShoppingBag },
    { key: 'supplier', Icon: Store },
    { key: 'admin', Icon: ShieldCheck },
  ]

  const safetyItems = [
    { key: 'cod', Icon: Banknote },
    { key: 'privacy', Icon: ShieldCheck },
    { key: 'realData', Icon: CheckCircle2 },
  ] as const

  return (
    <div className="text-off-white">
      {/* Cinematic Hero Banner */}
      <section className="relative overflow-hidden border-b border-off-white/10">
        <img
          src={cropImage}
          alt={t('pages.howItWorks.title')}
          className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-bg-dark/80 via-forest-deep/85 to-bg-dark/95"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-24 lg:px-8">
          <div className="animate-fade-up mx-auto max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-lime/35 bg-forest-deep/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-accent-lime backdrop-blur-md">
              <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
              {t('pages.howItWorks.eyebrow')}
            </span>

            <h1 className="bg-gradient-to-br from-off-white via-off-white to-accent-lime bg-clip-text text-4xl font-extrabold leading-[1.08] tracking-tight text-transparent sm:text-5xl lg:text-6xl">
              {t('pages.howItWorks.title')}
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-off-white/85 sm:text-lg">
              {t('pages.howItWorks.subtitle')}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                to="/signup"
                className="btn-glow-shimmer inline-flex items-center gap-2 rounded-xl bg-accent-green px-6 py-3.5 text-sm font-bold text-bg-dark transition-all hover:-translate-y-0.5 hover:bg-accent-lime"
              >
                {t('pages.howItWorks.ctaSignup')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/ai-tools"
                className="inline-flex items-center gap-2 rounded-xl border border-off-white/25 bg-forest-deep/70 px-6 py-3.5 text-sm font-semibold text-off-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-accent-lime/60"
              >
                {t('pages.howItWorks.ctaTools')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Editorial Journey */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-off-white sm:text-4xl">
            {t('pages.howItWorks.journeyTitle')}
          </h2>
          <p className="text-base text-off-white/75">{t('pages.howItWorks.journeySubtitle')}</p>
        </div>

        <div className="mt-12 space-y-10">
          {steps.map(({ key, num, Icon, img, to }, idx) => {
            const reversed = idx % 2 === 1
            return (
              <Reveal key={key} delay={idx * 70}>
                <article className="group glass-panel grid overflow-hidden rounded-3xl lg:grid-cols-12">
                  <div
                    className={`relative min-h-[240px] overflow-hidden sm:min-h-[300px] lg:col-span-6 ${
                      reversed ? 'lg:order-2' : ''
                    }`}
                  >
                    <img
                      src={img}
                      alt={t(`pages.howItWorks.steps.${key}.title`)}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      className={`absolute inset-0 ${
                        reversed
                          ? 'bg-gradient-to-t from-bg-dark/80 via-transparent to-bg-dark/25 lg:bg-gradient-to-r lg:from-bg-dark/85 lg:via-transparent lg:to-transparent'
                          : 'bg-gradient-to-t from-bg-dark/80 via-transparent to-bg-dark/25 lg:bg-gradient-to-l lg:from-bg-dark/85 lg:via-transparent lg:to-transparent'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full border border-off-white/20 bg-bg-dark/75 px-3.5 py-1.5 font-mono text-xs font-bold text-accent-lime backdrop-blur-md">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      STEP {num}
                    </span>
                  </div>

                  <div
                    className={`flex flex-col justify-center gap-4 p-7 sm:p-10 lg:col-span-6 ${
                      reversed ? 'lg:order-1' : ''
                    }`}
                  >
                    <span className="w-fit rounded-full bg-accent-green/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent-lime ring-1 ring-accent-green/35">
                      {t(`pages.howItWorks.steps.${key}.tag`)}
                    </span>
                    <h3 className="text-2xl font-extrabold text-off-white sm:text-3xl">
                      {t(`pages.howItWorks.steps.${key}.title`)}
                    </h3>
                    <p className="text-sm leading-relaxed text-off-white/80 sm:text-base">
                      {t(`pages.howItWorks.steps.${key}.desc`)}
                    </p>
                    <div className="pt-2">
                      <Link
                        to={to}
                        className="inline-flex items-center gap-2 rounded-xl bg-accent-green px-5 py-2.5 text-sm font-bold text-bg-dark transition-all hover:bg-accent-lime"
                      >
                        {t(`pages.howItWorks.steps.${key}.cta`)}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* Interactive Role Guide */}
      <section className="section-divider bg-forest-deep/40">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-off-white sm:text-4xl">
              {t('pages.howItWorks.rolesTitle')}
            </h2>
            <p className="text-sm text-off-white/75 sm:text-base">
              {t('pages.howItWorks.rolesSubtitle')}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t('pages.howItWorks.rolesTitle')}
            className="mx-auto mt-10 grid max-w-2xl grid-cols-2 gap-2 rounded-2xl border border-off-white/12 bg-bg-dark/70 p-2 backdrop-blur-xl sm:grid-cols-4"
          >
            {roles.map(({ key, Icon }) => {
              const selected = activeRole === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveRole(key)}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                    selected
                      ? 'bg-emerald-dark text-accent-lime ring-1 ring-accent-lime/45'
                      : 'text-off-white/75 hover:bg-forest-deep hover:text-off-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {t(`roles.${key}`)}
                </button>
              )
            })}
          </div>

          <div className="glass-panel mt-6 rounded-3xl p-7 sm:p-9">
            <h3 className="text-xl font-bold text-accent-lime">{t(`roles.${activeRole}`)}</h3>
            <ul className="mt-5 grid gap-3.5 sm:grid-cols-2">
              {(['p1', 'p2', 'p3', 'p4'] as const).map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 rounded-2xl border border-off-white/10 bg-bg-dark/55 p-4 text-sm text-off-white/85"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-accent-green"
                    aria-hidden="true"
                  />
                  <span>{t(`pages.howItWorks.roles.${activeRole}.${point}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Honesty & Security Strip */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold tracking-tight text-off-white">
          {t('pages.howItWorks.safetyTitle')}
        </h2>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {safetyItems.map(({ key, Icon }, i) => (
            <Reveal key={key} delay={i * 75}>
              <div className="glass-panel h-full rounded-2xl p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark text-accent-lime ring-1 ring-accent-green/35">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold text-off-white">
                  {t(`pages.howItWorks.safety.${key}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-off-white/75">
                  {t(`pages.howItWorks.safety.${key}.desc`)}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="glass-panel mt-12 flex flex-wrap items-center justify-between gap-6 rounded-3xl p-8 sm:p-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-extrabold text-off-white sm:text-3xl">
              {t('pages.howItWorks.finalTitle')}
            </h2>
            <p className="text-sm text-off-white/80 sm:text-base">
              {t('pages.howItWorks.finalSubtitle')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/weather"
              className="inline-flex items-center gap-2 rounded-xl border border-off-white/25 bg-forest-deep/70 px-5 py-3 text-sm font-semibold text-off-white hover:border-accent-lime/60"
            >
              <CloudSun className="h-4 w-4 text-accent-lime" aria-hidden="true" />
              {t('pages.howItWorks.finalWeather')}
            </Link>
            <Link
              to="/assistant"
              className="btn-glow-shimmer inline-flex items-center gap-2 rounded-xl bg-accent-green px-5 py-3 text-sm font-bold text-bg-dark hover:bg-accent-lime"
            >
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              {t('nav.assistant')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
