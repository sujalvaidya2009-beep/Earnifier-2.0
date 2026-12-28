import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { LogOut, Menu, Sprout, User, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '../hooks/useAuth'
import { LanguageSelector } from './LanguageSelector'

export function Navbar() {
  const { t } = useTranslation()
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-300 ${
      isActive
        ? 'bg-emerald-dark/90 text-accent-lime ring-1 ring-accent-lime/35 shadow-[0_0_20px_-6px_rgba(163,230,53,0.65)]'
        : 'text-off-white/85 hover:bg-forest-deep/85 hover:text-off-white'
    }`

  const handleLogout = async () => {
    await signOut()
    setMenuOpen(false)
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-off-white/10 bg-bg-dark/75 shadow-[0_8px_30px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to="/home"
          className="flex items-center gap-2.5 text-off-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-dark text-accent-lime ring-1 ring-accent-green/40">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-base font-bold tracking-tight">{t('brand.name')}</span>
            <span className="hidden text-[11px] font-medium text-accent-lime/90 sm:block">
              {t('brand.tagline')}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <NavLink to="/home" end className={navLinkClass}>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/ai-tools" className={navLinkClass}>
            {t('nav.aiTools')}
          </NavLink>
          <NavLink to="/marketplace/inputs" className={navLinkClass}>
            {t('nav.marketplace')}
          </NavLink>
          <NavLink to="/marketplace/produce" className={navLinkClass}>
            {t('nav.produce')}
          </NavLink>
          <NavLink to="/weather" className={navLinkClass}>
            {t('nav.weather')}
          </NavLink>
          <NavLink to="/assistant" className={navLinkClass}>
            {t('nav.assistant')}
          </NavLink>
          <NavLink to="/how-it-works" className={navLinkClass}>
            {t('nav.howItWorks')}
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            {t('nav.about')}
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              {t('nav.dashboard')}
            </NavLink>
          )}
          {profile?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              {t('nav.admin')}
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <LanguageSelector compact />
          {user ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-lg border border-off-white/15 bg-forest-deep/80 px-3 py-1.5 text-sm font-medium text-off-white transition-colors hover:border-accent-lime/50"
              >
                <User className="h-4 w-4 text-accent-lime" aria-hidden="true" />
                <span>{t('nav.profile')}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-off-white/80 transition-colors hover:bg-forest-deep hover:text-off-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t('nav.logout')}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-off-white/90 transition-colors hover:bg-forest-deep hover:text-off-white"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-accent-green px-4 py-1.5 text-sm font-semibold text-bg-dark transition-colors hover:bg-accent-lime"
              >
                {t('nav.signup')}
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-off-white/15 text-off-white md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="animate-menu-drop border-t border-off-white/10 bg-forest-deep px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <NavLink to="/home" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/ai-tools" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.aiTools')}
            </NavLink>
            <NavLink to="/marketplace/inputs" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.marketplace')}
            </NavLink>
            <NavLink to="/marketplace/produce" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.produce')}
            </NavLink>
            <NavLink to="/suppliers" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.suppliers')}
            </NavLink>
            <NavLink to="/market-insights" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.marketInsights')}
            </NavLink>
            <NavLink to="/weather" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.weather')}
            </NavLink>
            <NavLink to="/assistant" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.assistant')}
            </NavLink>
            <NavLink to="/how-it-works" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.howItWorks')}
            </NavLink>
            <NavLink to="/about" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              {t('nav.about')}
            </NavLink>
            {user && (
              <>
                <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  {t('nav.dashboard')}
                </NavLink>
                <NavLink to="/profile" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  {t('nav.profile')}
                </NavLink>
              </>
            )}
            {profile?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                {t('nav.admin')}
              </NavLink>
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-3 border-t border-off-white/10 pt-4">
            <LanguageSelector />
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-off-white/20 px-4 py-2 text-sm font-semibold text-off-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                {t('nav.logout')}
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-off-white/20 px-4 py-2 text-center text-sm font-semibold text-off-white"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-accent-green px-4 py-2 text-center text-sm font-semibold text-bg-dark"
                >
                  {t('nav.signup')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
