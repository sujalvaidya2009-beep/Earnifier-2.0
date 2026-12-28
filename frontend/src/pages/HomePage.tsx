import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  Banknote,
  BarChart3,
  ChevronDown,
  CloudRain,
  CloudSun,
  Droplets,
  ExternalLink,
  FlaskConical,
  Globe,
  Leaf,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Sun,
  TrendingUp,
  Wind,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import heroImage from '../assets/hero-farmland.jpg'
import cropImage from '../assets/crop-analysis.jpg'
import leafImage from '../assets/leaf-inspection.jpg'
import harvestImage from '../assets/mandi-harvest.jpg'
import inputsImage from '../assets/farm-inputs.jpg'
import { Reveal } from '../components/Reveal'
import { ComingSoonBadge } from '../components/StatusUI'
import { fetchWeather, type WeatherResponse } from '../services/api'

export function HomePage() {
  const { t } = useTranslation()
  const [openFaq, setOpenFaq] = useState<string | null>('q1')
  const [liveWeather, setLiveWeather] = useState<WeatherResponse | null>(null)
  const [hubWeather, setHubWeather] = useState<
    { city: string; state: string; temp: number | undefined; rain: number | undefined }[]
  >([])

  useEffect(() => {
    // Real live weather for Pune via Open-Meteo (no fake hardcoded numbers)
    fetchWeather(18.5204, 73.8567)
      .then(setLiveWeather)
      .catch(() => setLiveWeather(null))

    const hubs = [
      { city: 'Pune', state: 'MH', lat: 18.5204, lon: 73.8567 },
      { city: 'Nashik', state: 'MH', lat: 19.9975, lon: 73.7898 },
      { city: 'Nagpur', state: 'MH', lat: 21.1458, lon: 79.0882 },
      { city: 'Indore', state: 'MP', lat: 22.7196, lon: 75.8577 },
      { city: 'Ludhiana', state: 'PB', lat: 30.901, lon: 75.8573 },
    ]
    Promise.allSettled(hubs.map((h) => fetchWeather(h.lat, h.lon))).then((results) => {
      const live: { city: string; state: string; temp: number | undefined; rain: number | undefined }[] = []
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          live.push({
            city: hubs[idx].city,
            state: hubs[idx].state,
            temp: res.value.current.temperature_2m,
            rain: res.value.current.precipitation,
          })
        }
      })
      setHubWeather(live)
    })
  }, [])

  const aiCards = [
    { key: 'crop', Icon: Sprout, to: '/ai-tools/crop', img: cropImage },
    { key: 'disease', Icon: Leaf, to: '/ai-tools/disease', img: leafImage },
    { key: 'price', Icon: TrendingUp, to: '/ai-tools/price', img: harvestImage },
    { key: 'fertilizer', Icon: FlaskConical, to: '/ai-tools/fertilizer', img: inputsImage },
  ] as const

  const whyUs = [
    { key: 'honestAi', Icon: Sparkles },
    { key: 'multilingual', Icon: Globe },
    { key: 'privacy', Icon: ShieldCheck },
    { key: 'cod', Icon: Banknote },
  ] as const

  const previews = [
    { key: 'products', Icon: ShoppingBag, to: '/marketplace/inputs', img: inputsImage },
    { key: 'market', Icon: BarChart3, to: '/market-insights', img: harvestImage },
    { key: 'suppliers', Icon: Store, to: '/suppliers', img: cropImage },
    { key: 'weather', Icon: CloudSun, to: '/weather', img: heroImage },
  ] as const

  const faqKeys = ['q1', 'q2', 'q3', 'q4', 'q5'] as const

  return (
    <div className="text-off-white">
      {/* Cinematic Full-Bleed Hero */}
      <section className="relative overflow-hidden border-b border-off-white/10">
        <img
          src={heroImage}
          alt={t('home.heroImageAlt')}
          className="animate-hero-zoom absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-bg-dark/95 via-forest-deep/80 to-bg-dark/45"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-bg-dark via-transparent to-bg-dark/40"
          aria-hidden="true"
        />
        {/* Ambient drifting emerald/lime light orbs */}
        <div
          className="animate-orb-float pointer-events-none absolute -left-24 top-16 h-80 w-80 rounded-full bg-accent-green/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="animate-orb-float-slow pointer-events-none absolute -right-16 bottom-12 h-96 w-96 rounded-full bg-accent-lime/12 blur-3xl"
          aria-hidden="true"
        />
        {/* Delicate floating sunlit dew bokeh particles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {[
            { left: '14%', bottom: '12%', dur: '8s', delay: '0s', size: 'h-1.5 w-1.5' },
            { left: '28%', bottom: '18%', dur: '11s', delay: '1.6s', size: 'h-2 w-2' },
            { left: '46%', bottom: '8%', dur: '9.5s', delay: '3.2s', size: 'h-1.5 w-1.5' },
            { left: '66%', bottom: '22%', dur: '10s', delay: '0.8s', size: 'h-2 w-2' },
            { left: '82%', bottom: '14%', dur: '12s', delay: '2.4s', size: 'h-1.5 w-1.5' },
            { left: '91%', bottom: '28%', dur: '9s', delay: '4.1s', size: 'h-1 w-1' },
          ].map((p, i) => (
            <span
              key={i}
              className={`animate-particle absolute rounded-full bg-accent-lime/70 shadow-[0_0_10px_#A3E635] ${p.size}`}
              style={
                {
                  left: p.left,
                  bottom: p.bottom,
                  '--p-dur': p.dur,
                  '--p-delay': p.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-12 lg:px-8 lg:py-32">
          <div className="animate-fade-up space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-lime/35 bg-forest-deep/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-accent-lime shadow-lg backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent-green shadow-[0_0_8px_#22C55E]" aria-hidden="true" />
              {t('home.heroEyebrow')}
            </span>

            <h1 className="bg-gradient-to-br from-off-white via-off-white to-accent-lime bg-clip-text text-4xl font-extrabold leading-[1.06] tracking-tight text-transparent drop-shadow-sm sm:text-5xl lg:text-6xl">
              {t('home.heroTitle')}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-off-white/90 sm:text-lg">
              {t('home.heroSubtitle')}
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                to="/ai-tools"
                className="btn-glow-shimmer inline-flex items-center gap-2 rounded-xl bg-accent-green px-6 py-3.5 text-sm font-bold text-bg-dark transition-all hover:-translate-y-0.5 hover:bg-accent-lime"
              >
                {t('home.heroCtaFeatures')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/marketplace/inputs"
                className="inline-flex items-center gap-2 rounded-xl border border-off-white/25 bg-forest-deep/65 px-6 py-3.5 text-sm font-semibold text-off-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-accent-lime/60 hover:bg-forest-deep/85"
              >
                {t('home.heroCtaMarketplace')}
              </Link>
            </div>

            <p className="max-w-xl rounded-xl border border-off-white/15 bg-bg-dark/65 px-4 py-3 text-xs leading-relaxed text-off-white/80 backdrop-blur-md">
              {t('home.heroNotice')}
            </p>
          </div>

          {/* Realistic Floating Live Panel (100% real data — no fake stats) */}
          <aside className="animate-fade-up lg:col-span-5" style={{ animationDelay: '160ms' }}>
            <div className="animate-float-gentle glass-panel space-y-5 rounded-3xl p-6 sm:p-7">
              <div className="flex items-center justify-between border-b border-off-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-dark text-accent-lime ring-1 ring-accent-green/40">
                    <CloudSun className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-off-white/65">Pune, Maharashtra</p>
                    <p className="text-sm font-bold text-off-white">Open-Meteo Live</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-green/15 px-2.5 py-1 text-[11px] font-semibold text-accent-lime ring-1 ring-accent-green/35">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-lime opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-lime" />
                  </span>
                  LIVE
                </span>
              </div>

              {liveWeather ? (
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-off-white/10 bg-bg-dark/55 p-3.5">
                    <p className="text-[11px] text-off-white/65">{t('pages.weather.temperature')}</p>
                    <p className="mt-1 text-2xl font-extrabold text-accent-lime">
                      {liveWeather.current.temperature_2m ?? '—'}°C
                    </p>
                  </div>
                  <div className="rounded-2xl border border-off-white/10 bg-bg-dark/55 p-3.5">
                    <p className="flex items-center gap-1 text-[11px] text-off-white/65">
                      <Droplets className="h-3 w-3 text-accent-green" aria-hidden="true" />
                      Rain
                    </p>
                    <p className="mt-1 text-xl font-bold text-off-white">
                      {liveWeather.current.precipitation ?? 0} mm
                    </p>
                  </div>
                  <div className="rounded-2xl border border-off-white/10 bg-bg-dark/55 p-3.5">
                    <p className="flex items-center gap-1 text-[11px] text-off-white/65">
                      <Wind className="h-3 w-3 text-accent-green" aria-hidden="true" />
                      Wind
                    </p>
                    <p className="mt-1 text-xl font-bold text-off-white">
                      {liveWeather.current.wind_speed_10m ?? '—'}
                    </p>
                  </div>
                </div>
              ) : (
                <Link
                  to="/weather"
                  className="block rounded-2xl border border-off-white/10 bg-bg-dark/55 px-4 py-3 text-sm text-off-white/80 hover:border-accent-lime/50"
                >
                  {t('pages.weather.title')} →
                </Link>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link
                  to="/assistant"
                  className="group flex items-center gap-3 rounded-2xl border border-off-white/12 bg-bg-dark/55 p-3.5 transition-colors hover:border-accent-lime/45 hover:bg-emerald-dark/45"
                >
                  <MessageSquareText className="h-5 w-5 shrink-0 text-accent-lime" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-off-white">{t('nav.assistant')}</p>
                    <p className="truncate text-[11px] text-off-white/65">EN · HI · MR</p>
                  </div>
                </Link>
                <Link
                  to="/marketplace/produce"
                  className="group flex items-center gap-3 rounded-2xl border border-off-white/12 bg-bg-dark/55 p-3.5 transition-colors hover:border-accent-lime/45 hover:bg-emerald-dark/45"
                >
                  <Sprout className="h-5 w-5 shrink-0 text-accent-lime" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-off-white">{t('nav.produce')}</p>
                    <p className="truncate text-[11px] text-off-white/65">COD only</p>
                  </div>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Live Indian Agri-Hub Weather Strip (100% real Open-Meteo data) */}
      {hubWeather.length > 0 && (
        <section className="border-b border-off-white/10 bg-forest-deep/65 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent-lime">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-lime opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-lime" />
              </span>
              Open-Meteo Live Weather
            </span>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
              {hubWeather.map((hub) => (
                <Link
                  key={hub.city}
                  to="/weather"
                  className="inline-flex items-center gap-1.5 text-off-white/85 transition-colors hover:text-accent-lime"
                >
                  <MapPin className="h-3.5 w-3.5 text-accent-green" aria-hidden="true" />
                  <span className="font-semibold text-off-white">{hub.city}</span>
                  <span className="text-off-white/50">({hub.state})</span>
                  <span className="font-mono font-bold text-accent-lime">
                    {hub.temp ?? '—'}°C
                  </span>
                  <span className="text-off-white/60">· {hub.rain ?? 0} mm</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Four AI Feature Cards with Real Editorial Photography */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-off-white sm:text-4xl">
              {t('home.aiSectionTitle')}
            </h2>
            <p className="text-base text-off-white/75">{t('home.aiSectionSubtitle')}</p>
          </div>
          <Link
            to="/ai-tools"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-lime hover:underline"
          >
            {t('home.heroCtaFeatures')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {aiCards.map(({ key, Icon, to, img }, i) => (
            <Reveal key={key} delay={i * 75}>
              <Link
                to={to}
                className="group relative flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-off-white/12 bg-forest-deep shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-accent-lime/50 hover:shadow-[0_24px_60px_-20px_rgba(34,197,94,0.32)]"
              >
              <img
                src={img}
                alt={t(`home.aiCards.${key}.title`)}
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="photo-card-overlay absolute inset-0" aria-hidden="true" />

              <div className="relative flex flex-1 flex-col justify-between p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-dark/70 text-accent-lime ring-1 ring-off-white/20 backdrop-blur-md">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ComingSoonBadge label={t('common.comingSoon')} />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-off-white">
                    {t(`home.aiCards.${key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-off-white/85">
                    {t(`home.aiCards.${key}.desc`)}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-lime">
                    {t(`home.aiCards.${key}.phase`)}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </p>
                </div>
              </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Why Us */}
      <section className="section-divider bg-forest-deep/45">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-off-white">
              {t('home.whyUsTitle')}
            </h2>
            <p className="text-base text-off-white/75">{t('home.whyUsSubtitle')}</p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyUs.map(({ key, Icon }, i) => (
              <Reveal key={key} delay={i * 70}>
                <div className="glass-panel h-full rounded-2xl p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-dark/80 text-accent-lime ring-1 ring-accent-green/30">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-off-white">
                    {t(`home.whyUs.${key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-off-white/75">
                    {t(`home.whyUs.${key}.desc`)}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight text-off-white">
            {t('home.howItWorksTitle')}
          </h2>
          <Link
            to="/how-it-works"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-lime hover:underline"
          >
            {t('nav.howItWorks')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(['step1', 'step2', 'step3'] as const).map((step, i) => (
            <Reveal key={step} delay={i * 90}>
              <div className="glass-panel relative h-full overflow-hidden rounded-2xl p-7">
                <span
                  className="pointer-events-none absolute -right-2 -top-4 text-7xl font-black text-accent-lime/10"
                  aria-hidden="true"
                >
                  0{i + 1}
                </span>
                <h3 className="relative text-lg font-bold text-accent-lime">
                  {t(`home.howItWorksSteps.${step}.title`)}
                </h3>
                <p className="relative mt-3 text-sm leading-relaxed text-off-white/80">
                  {t(`home.howItWorksSteps.${step}.desc`)}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Platform Modules with Real Photography */}
      <section
        id="upcoming-modules"
        className="section-divider scroll-mt-20 bg-forest-deep/35"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <h2 className="text-3xl font-bold tracking-tight text-off-white">
              {t('home.previewsTitle')}
            </h2>
            <p className="text-base text-off-white/75">{t('home.previewsSubtitle')}</p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {previews.map(({ key, Icon, to, img }, i) => (
              <Reveal key={key} delay={i * 75}>
                <Link
                  to={to}
                  className="group glass-panel glass-panel-hover flex h-full flex-col overflow-hidden rounded-2xl"
                >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={img}
                    alt={t(`home.previews.${key}.title`)}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-dark/90 via-transparent to-transparent" aria-hidden="true" />
                  <span className="absolute left-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg bg-bg-dark/75 text-accent-lime ring-1 ring-off-white/20 backdrop-blur-sm">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-bold text-off-white">
                    {t(`home.previews.${key}.title`)}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-off-white/75">
                    {t(`home.previews.${key}.desc`)}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-lime">
                    {t('pages.openTool')}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Real Indian Cropping Calendar & Official Resources */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-lime">
            Indian Farming Reference
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-off-white sm:text-4xl">
            Major Cropping Seasons Across India
          </h2>
          <p className="text-sm text-off-white/75">
            Real seasonal sowing windows used by farmers across India — always verify exact dates
            with local monsoon forecasts and your Krishi Vigyan Kendra (KVK).
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              name: 'Kharif (Monsoon)',
              months: 'June – October',
              crops: 'Rice, Cotton, Soybean, Maize, Bajra, Tur Dal, Groundnut',
              tip: 'Prioritize field drainage, seed treatment, and watching weekly rainfall forecasts.',
              Icon: CloudRain,
              img: heroImage,
            },
            {
              name: 'Rabi (Winter)',
              months: 'October – March',
              crops: 'Wheat, Chickpea (Chana), Mustard, Onion, Potato, Barley',
              tip: 'Use residual soil moisture wisely and confirm NPK needs through a lab soil test.',
              Icon: Sprout,
              img: cropImage,
            },
            {
              name: 'Zaid (Summer)',
              months: 'March – June',
              crops: 'Watermelon, Cucumber, Muskmelon, Fodder, Moong, Vegetables',
              tip: 'Drip irrigation and mulching reduce evaporation loss during peak heat.',
              Icon: Sun,
              img: inputsImage,
            },
          ].map(({ name, months, crops, tip, Icon, img }, i) => (
            <Reveal key={name} delay={i * 80}>
              <article className="group glass-panel flex h-full flex-col overflow-hidden rounded-3xl">
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={img}
                    alt={name}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="photo-card-overlay absolute inset-0" aria-hidden="true" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-off-white">
                      <Icon className="h-4 w-4 text-accent-lime" aria-hidden="true" />
                      {name}
                    </span>
                    <span className="rounded-full bg-bg-dark/75 px-2.5 py-0.5 text-[11px] font-semibold text-accent-lime backdrop-blur-md">
                      {months}
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-6 text-sm">
                  <p className="font-medium text-off-white/90">{crops}</p>
                  <p className="text-xs leading-relaxed text-off-white/70">{tip}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {/* Verified Official Government Portals */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Soil Health Card Portal',
              desc: 'Official Govt. of India soil testing & nutrient status portal.',
              href: 'https://soilhealth.dac.gov.in/',
            },
            {
              title: 'ICAR Krishi Vigyan Kendra',
              desc: 'Find verified local agriculture scientists and advisory centers.',
              href: 'https://kvk.icar.gov.in/',
            },
            {
              title: 'Agmarknet Mandi Prices',
              desc: 'Official daily wholesale market price portal across India.',
              href: 'https://agmarknet.gov.in/',
            },
          ].map((portal) => (
            <a
              key={portal.href}
              href={portal.href}
              target="_blank"
              rel="noreferrer"
              className="glass-panel glass-panel-hover flex items-start justify-between gap-3 rounded-2xl p-5"
            >
              <div>
                <h3 className="text-sm font-bold text-off-white">{portal.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-off-white/70">{portal.desc}</p>
              </div>
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-accent-lime" aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="text-center text-3xl font-bold tracking-tight text-off-white">
          {t('home.faqTitle')}
        </h2>

        <div className="mt-10 space-y-3">
          {faqKeys.map((key) => {
            const isOpen = openFaq === key
            return (
              <div
                key={key}
                className="overflow-hidden rounded-2xl border border-off-white/12 bg-forest-deep/60 backdrop-blur-sm transition-colors hover:border-off-white/20"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : key)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-off-white hover:bg-emerald-dark/40 sm:text-base"
                >
                  <span>{t(`home.faqs.${key}.q`)}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-accent-lime transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div className="accordion-content" data-open={isOpen}>
                  <div className="accordion-inner">
                    <p className="border-t border-off-white/10 px-5 py-4 text-sm leading-relaxed text-off-white/90">
                      {t(`home.faqs.${key}.a`)}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
