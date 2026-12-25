import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Leaf,
  Lock,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Sparkles,
  Sprout,
  TrendingUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

import heroImage from '../assets/hero-farmland.jpg'
import cropImage from '../assets/crop-analysis.jpg'
import leafImage from '../assets/leaf-inspection.jpg'
import harvestImage from '../assets/mandi-harvest.jpg'
import inputsImage from '../assets/farm-inputs.jpg'
import { Reveal } from '../components/Reveal'
import { ComingSoonBadge } from '../components/StatusUI'
import { fetchModelsStatus } from '../services/api'

type ToolKey = 'crop' | 'disease' | 'price' | 'fertilizer'
type ModelStatusMap = Record<string, { ready: boolean; model_type: string; dataset_needed: string }>

export function AiToolsPage() {
  const { t } = useTranslation()
  const [modelsStatus, setModelsStatus] = useState<ModelStatusMap | null>(null)
  const [activeKey, setActiveKey] = useState<ToolKey>('crop')

  useEffect(() => {
    fetchModelsStatus()
      .then(setModelsStatus)
      .catch(() => setModelsStatus(null))
  }, [])

  const tools = [
    { key: 'crop' as const, Icon: Sprout, to: '/ai-tools/crop', img: cropImage, num: '01' },
    { key: 'disease' as const, Icon: Leaf, to: '/ai-tools/disease', img: leafImage, num: '02' },
    { key: 'price' as const, Icon: TrendingUp, to: '/ai-tools/price', img: harvestImage, num: '03' },
    { key: 'fertilizer' as const, Icon: FlaskConical, to: '/ai-tools/fertilizer', img: inputsImage, num: '04' },
  ]

  const activeTool = tools.find((item) => item.key === activeKey) ?? tools[0]
  const activeReady = modelsStatus?.[activeTool.key]?.ready ?? false
  const readyCount = modelsStatus
    ? Object.values(modelsStatus).filter((m) => m.ready).length
    : 0

  return (
    <div className="text-off-white">
      {/* Interactive Studio Spotlight Hero */}
      <section className="relative overflow-hidden border-b border-off-white/10">
        <img
          src={heroImage}
          alt={t('home.heroImageAlt')}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-25"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-bg-dark/80 via-forest-deep/90 to-bg-dark"
          aria-hidden="true"
        />
        {/* Ambient glow orb */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent-green/12 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-5 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-lime/35 bg-forest-deep/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-accent-lime backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('aiTools.eyebrow')}
            </span>

            <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-off-white sm:text-5xl lg:text-6xl">
              {t('aiTools.title')}
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-off-white/80 sm:text-lg">
              {t('aiTools.subtitle')}
            </p>
          </div>

          {/* Interactive Tab Switcher */}
          <div
            role="tablist"
            aria-label={t('aiTools.eyebrow')}
            className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-2.5 rounded-2xl border border-off-white/12 bg-bg-dark/70 p-2 backdrop-blur-xl sm:grid-cols-4"
          >
            {tools.map(({ key, Icon, num }) => {
              const selected = activeKey === key
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveKey(key)}
                  className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-3 py-3 text-center transition-all ${
                    selected
                      ? 'bg-emerald-dark text-accent-lime shadow-[0_8px_24px_-8px_rgba(34,197,94,0.5)] ring-1 ring-accent-lime/45'
                      : 'text-off-white/75 hover:bg-forest-deep/80 hover:text-off-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] opacity-70">{num}</span>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-semibold leading-tight">
                    {t(`aiTools.tools.${key}.title`)}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Live Cross-Fading Spotlight Stage */}
          <div className="glass-panel mt-6 overflow-hidden rounded-3xl">
            <div className="grid lg:grid-cols-12">
              <div className="relative min-h-[290px] overflow-hidden sm:min-h-[380px] lg:col-span-7">
                <img
                  key={activeTool.key}
                  src={activeTool.img}
                  alt={t(`aiTools.tools.${activeTool.key}.title`)}
                  className="animate-fade-up absolute inset-0 h-full w-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-bg-dark/90 via-bg-dark/25 to-bg-dark/30 lg:bg-gradient-to-r lg:from-transparent lg:via-bg-dark/15 lg:to-bg-dark/85"
                  aria-hidden="true"
                />

                {/* Realistic Domain Visual Overlay per Tool (No fake data!) */}
                {activeTool.key === 'crop' && (
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap gap-2">
                    {['N', 'P', 'K', '°C', '% RH', 'pH', 'mm Rain'].map((chip) => (
                      <span
                        key={chip}
                        className="rounded-lg border border-accent-lime/30 bg-bg-dark/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-accent-lime backdrop-blur-md"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                {activeTool.key === 'disease' && (
                  <div className="pointer-events-none absolute inset-6 sm:inset-10" aria-hidden="true">
                    {/* Realistic camera viewfinder corners */}
                    <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-2 border-t-2 border-accent-lime/80" />
                    <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-2 border-t-2 border-accent-lime/80" />
                    <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-xl border-b-2 border-l-2 border-accent-lime/80" />
                    <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-xl border-b-2 border-r-2 border-accent-lime/80" />
                    <span className="animate-scan-line absolute left-3 right-3 h-0.5 rounded-full bg-gradient-to-r from-transparent via-accent-lime to-transparent shadow-[0_0_12px_#A3E635]" />
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-off-white/20 bg-bg-dark/80 px-3 py-1 text-[11px] font-medium text-off-white/90 backdrop-blur-md">
                      Blur check · Foliage check · Confidence gate
                    </div>
                  </div>
                )}

                {activeTool.key === 'price' && (
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center gap-2 rounded-2xl border border-off-white/15 bg-bg-dark/80 p-3 text-xs backdrop-blur-md">
                    <span className="rounded-md bg-forest-deep px-2.5 py-1 text-off-white/80">
                      Past Prices
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-accent-lime" aria-hidden="true" />
                    <span className="rounded-md bg-forest-deep px-2.5 py-1 text-off-white/80">
                      Date Split
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-accent-lime" aria-hidden="true" />
                    <span className="rounded-md bg-accent-green/20 px-2.5 py-1 font-semibold text-accent-lime">
                      vs Baseline
                    </span>
                  </div>
                )}

                {activeTool.key === 'fertilizer' && (
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center gap-2 rounded-2xl border border-off-white/15 bg-bg-dark/80 p-3 text-xs backdrop-blur-md">
                    <span className="rounded-md bg-forest-deep px-2.5 py-1 text-off-white/80">
                      Soil &amp; Crop Inputs
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-accent-lime" aria-hidden="true" />
                    <span className="rounded-md bg-accent-green/20 px-2.5 py-1 font-semibold text-accent-lime">
                      Category + Soil Test Advice
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between gap-6 p-7 sm:p-9 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-widest text-accent-lime">
                      MODEL {activeTool.num} · {t(`aiTools.tools.${activeTool.key}.phase`)}
                    </span>
                    {activeReady ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent-green/20 px-2.5 py-1 text-[11px] font-semibold text-accent-lime ring-1 ring-accent-green/45">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Ready
                      </span>
                    ) : (
                      <ComingSoonBadge label={t('common.comingSoon')} />
                    )}
                  </div>

                  <h2 className="text-3xl font-extrabold tracking-tight text-off-white">
                    {t(`aiTools.tools.${activeTool.key}.title`)}
                  </h2>

                  <p className="inline-block rounded-lg border border-off-white/12 bg-bg-dark/65 px-3 py-1 text-xs font-medium text-off-white/80">
                    {t(`aiTools.tools.${activeTool.key}.model`)}
                  </p>

                  <div className="space-y-3 pt-1 text-sm">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-accent-green">
                        {t('aiTools.inputsLabel')}
                      </p>
                      <p className="mt-1 leading-relaxed text-off-white/85">
                        {t(`aiTools.tools.${activeTool.key}.inputs`)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-accent-green">
                        {t('aiTools.evaluationLabel')}
                      </p>
                      <p className="mt-1 leading-relaxed text-off-white/85">
                        {t(`aiTools.tools.${activeTool.key}.eval`)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={activeTool.to}
                    className="btn-glow-shimmer inline-flex items-center gap-2 rounded-xl bg-accent-green px-6 py-3 text-sm font-bold text-bg-dark transition-all hover:-translate-y-0.5 hover:bg-accent-lime"
                  >
                    {t('pages.openTool')}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  {modelsStatus && (
                    <span className="text-xs text-off-white/65">
                      Backend: {readyCount} / 4 trained
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid: All 4 Models at a Glance */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {tools.map(({ key, Icon, to, img, num }, i) => {
            const isSelected = activeKey === key
            return (
              <Reveal key={key} delay={i * 75}>
                <Link
                  to={to}
                  onMouseEnter={() => setActiveKey(key)}
                  className={`group relative flex min-h-[290px] flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1.5 ${
                  isSelected
                    ? 'border-accent-lime/60 shadow-[0_24px_60px_-20px_rgba(34,197,94,0.35)]'
                    : 'border-off-white/12 hover:border-accent-lime/45'
                }`}
              >
                <img
                  src={img}
                  alt={t(`aiTools.tools.${key}.title`)}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="photo-card-overlay absolute inset-0" aria-hidden="true" />

                <div className="relative flex flex-1 flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-dark/75 text-accent-lime ring-1 ring-off-white/20 backdrop-blur-md">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold text-off-white/60">{num}</span>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-lime">
                      {t(`aiTools.tools.${key}.phase`)}
                    </p>
                    <h3 className="text-lg font-bold text-off-white">
                      {t(`aiTools.tools.${key}.title`)}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-off-white/75">
                      {t(`aiTools.tools.${key}.model`)}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-accent-lime">
                      {t('pages.openTool')}
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
                </Link>
              </Reveal>
            )
          })}
        </div>
      </section>

      {/* Responsible AI Bento Strip */}
      <section className="section-divider bg-forest-deep/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="glass-panel rounded-2xl p-6">
              <ShieldCheck className="h-6 w-6 text-accent-lime" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-off-white">
                {t('home.whyUs.honestAi.title')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-off-white/75">
                {t('home.whyUs.honestAi.desc')}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6">
              <Scale className="h-6 w-6 text-accent-lime" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-off-white">
                {t('aiTools.evaluationLabel')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-off-white/75">
                {t('aiTools.subtitle')}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-6">
              <Lock className="h-6 w-6 text-accent-lime" aria-hidden="true" />
              <h3 className="mt-4 text-base font-bold text-off-white">
                {t('home.whyUs.privacy.title')}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-off-white/75">
                {t('home.whyUs.privacy.desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Live AI Assistant Callout */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="glass-panel relative overflow-hidden rounded-3xl p-8 sm:p-10">
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-accent-green/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-green/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-accent-lime ring-1 ring-accent-green/40">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-lime" aria-hidden="true" />
                LIVE · EN · HI · MR
              </span>
              <h2 className="text-2xl font-extrabold text-off-white sm:text-3xl">
                {t('pages.assistant.title')}
              </h2>
              <p className="text-sm leading-relaxed text-off-white/80">
                {t('pages.assistant.emptyPrompt')}
              </p>
            </div>

            <Link
              to="/assistant"
              className="btn-glow-shimmer inline-flex items-center gap-2 rounded-xl bg-accent-green px-6 py-3.5 text-sm font-bold text-bg-dark transition-all hover:-translate-y-0.5 hover:bg-accent-lime"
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
