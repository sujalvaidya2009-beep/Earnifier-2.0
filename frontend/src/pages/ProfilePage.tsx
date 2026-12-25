import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { MapPin, Shield, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { AlertBanner, EmptyState, LoadingState } from '../components/StatusUI'
import { useAuth } from '../hooks/useAuth'
import { setAppLanguage } from '../i18n'
import {
  createMyLocation,
  deleteMyLocation,
  fetchMyLocations,
  updateMyProfile,
} from '../services/api'
import type { FarmerLocation, SupportedLanguage } from '../types/auth'

export function ProfilePage() {
  const { t } = useTranslation()
  const { session, profile, profileError, refreshProfile } = useAuth()
  const token = session?.access_token ?? ''

  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [language, setLanguage] = useState<SupportedLanguage>('en')
  const [stateVal, setStateVal] = useState('')
  const [district, setDistrict] = useState('')
  const [village, setVillage] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [locations, setLocations] = useState<FarmerLocation[]>([])
  const [loadingLocations, setLoadingLocations] = useState(false)
  const [locLabel, setLocLabel] = useState('')
  const [locState, setLocState] = useState('')
  const [locDistrict, setLocDistrict] = useState('')
  const [locVillage, setLocVillage] = useState('')
  const [locPincode, setLocPincode] = useState('')
  const [locMsg, setLocMsg] = useState<string | null>(null)
  const [locError, setLocError] = useState<string | null>(null)
  const [addingLoc, setAddingLoc] = useState(false)

  useEffect(() => {
    if (!profile) return
    setFullName(profile.full_name ?? '')
    setPhone(profile.phone ?? '')
    setLanguage(profile.preferred_language ?? 'en')
    setStateVal(profile.state ?? '')
    setDistrict(profile.district ?? '')
    setVillage(profile.village ?? '')
  }, [profile])

  const loadLocations = useCallback(async () => {
    if (!token) return
    setLoadingLocations(true)
    try {
      const items = await fetchMyLocations(token)
      setLocations(items)
    } catch (err) {
      setLocError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setLoadingLocations(false)
    }
  }, [token, t])

  useEffect(() => {
    void loadLocations()
  }, [loadLocations])

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    setSaveError(null)
    setSaveMsg(null)

    if (!fullName.trim()) {
      setSaveError(t('auth.errors.missingName'))
      return
    }

    setSaving(true)
    try {
      const updated = await updateMyProfile(token, {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        preferred_language: language,
        state: stateVal.trim() || null,
        district: district.trim() || null,
        village: village.trim() || null,
      })
      void setAppLanguage(updated.preferred_language)
      await refreshProfile()
      setSaveMsg(t('profile.savedSuccess'))
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setSaving(false)
    }
  }

  const handleAddLocation = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    setLocError(null)
    setLocMsg(null)

    if (!locLabel.trim() || !locState.trim() || !locDistrict.trim()) {
      setLocError('Please fill in location name, state, and district.')
      return
    }

    setAddingLoc(true)
    try {
      const created = await createMyLocation(token, {
        label: locLabel.trim(),
        state: locState.trim(),
        district: locDistrict.trim(),
        village: locVillage.trim() || null,
        pincode: locPincode.trim() || null,
        is_primary: locations.length === 0,
      })
      setLocations((prev) => [created, ...prev])
      setLocLabel('')
      setLocState('')
      setLocDistrict('')
      setLocVillage('')
      setLocPincode('')
      setLocMsg(t('profile.locationAdded'))
    } catch (err) {
      setLocError(err instanceof Error ? err.message : t('common.error'))
    } finally {
      setAddingLoc(false)
    }
  }

  const handleDeleteLocation = async (id: string) => {
    if (!token) return
    setLocError(null)
    setLocMsg(null)
    try {
      await deleteMyLocation(token, id)
      setLocations((prev) => prev.filter((item) => item.id !== id))
      setLocMsg(t('profile.locationDeleted'))
    } catch (err) {
      setLocError(err instanceof Error ? err.message : t('common.error'))
    }
  }

  if (profileError && !profile) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-14">
        <AlertBanner variant="error" title={t('common.error')} message={profileError} />
      </section>
    )
  }

  if (!profile) {
    return <LoadingState message={t('common.loading')} />
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-off-white">{t('profile.title')}</h1>
          <p className="mt-1 text-sm text-off-white/75">{t('profile.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-green/40 bg-emerald-dark/70 px-3.5 py-1 text-xs font-semibold text-accent-lime">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            {t(`roles.${profile.role}`)}
          </span>
          {profile.role === 'supplier' && (
            <span className="rounded-full border border-off-white/20 bg-forest-deep px-3 py-1 text-xs font-medium text-off-white/85">
              {profile.is_approved ? t('roles.approved') : t('roles.pendingApproval')}
            </span>
          )}
        </div>
      </header>

      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-off-white">{t('profile.accountDetails')}</h2>

        {saveError && (
          <div className="mt-4">
            <AlertBanner variant="error" message={saveError} />
          </div>
        )}
        {saveMsg && (
          <div className="mt-4">
            <AlertBanner variant="success" message={saveMsg} />
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-email" className="block text-sm font-medium text-off-white/90">
              {t('auth.email')}
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={profile.email ?? session?.user.email ?? ''}
              className="mt-1.5 w-full rounded-xl border border-off-white/10 bg-bg-dark/40 px-3.5 py-2.5 text-sm text-off-white/60"
            />
          </div>

          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-off-white/90">
              {t('auth.fullName')}
            </label>
            <input
              id="profile-name"
              type="text"
              maxLength={120}
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-sm font-medium text-off-white/90">
              {t('profile.phone')}
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('profile.phonePlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="profile-lang" className="block text-sm font-medium text-off-white/90">
              {t('common.language')}
            </label>
            <select
              id="profile-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark px-3.5 py-2.5 text-sm text-off-white focus:border-accent-lime focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>

          <div>
            <label htmlFor="profile-state" className="block text-sm font-medium text-off-white/90">
              {t('profile.state')}
            </label>
            <input
              id="profile-state"
              type="text"
              maxLength={80}
              value={stateVal}
              onChange={(e) => setStateVal(e.target.value)}
              placeholder={t('profile.statePlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-district"
              className="block text-sm font-medium text-off-white/90"
            >
              {t('profile.district')}
            </label>
            <input
              id="profile-district"
              type="text"
              maxLength={80}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder={t('profile.districtPlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="profile-village" className="block text-sm font-medium text-off-white/90">
              {t('profile.village')}
            </label>
            <input
              id="profile-village"
              type="text"
              maxLength={100}
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder={t('profile.villagePlaceholder')}
              className="mt-1.5 w-full rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl bg-accent-green px-6 py-2.5 text-sm font-bold text-bg-dark transition-colors hover:bg-accent-lime disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      </section>

      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-off-white">{t('profile.locationsTitle')}</h2>
        <p className="mt-1 text-sm text-off-white/75">{t('profile.locationsSubtitle')}</p>

        {locError && (
          <div className="mt-4">
            <AlertBanner variant="error" message={locError} />
          </div>
        )}
        {locMsg && (
          <div className="mt-4">
            <AlertBanner variant="success" message={locMsg} />
          </div>
        )}

        <form onSubmit={handleAddLocation} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            maxLength={80}
            required
            aria-label={t('profile.locationLabel')}
            value={locLabel}
            onChange={(e) => setLocLabel(e.target.value)}
            placeholder={t('profile.locationLabelPlaceholder')}
            className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
          />
          <input
            type="text"
            maxLength={80}
            required
            aria-label={t('profile.state')}
            value={locState}
            onChange={(e) => setLocState(e.target.value)}
            placeholder={t('profile.statePlaceholder')}
            className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
          />
          <input
            type="text"
            maxLength={80}
            required
            aria-label={t('profile.district')}
            value={locDistrict}
            onChange={(e) => setLocDistrict(e.target.value)}
            placeholder={t('profile.districtPlaceholder')}
            className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
          />
          <input
            type="text"
            maxLength={100}
            aria-label={t('profile.village')}
            value={locVillage}
            onChange={(e) => setLocVillage(e.target.value)}
            placeholder={t('profile.villagePlaceholder')}
            className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
          />
          <input
            type="text"
            maxLength={6}
            aria-label={t('profile.pincode')}
            value={locPincode}
            onChange={(e) => setLocPincode(e.target.value)}
            placeholder={t('profile.pincodePlaceholder')}
            className="rounded-xl border border-off-white/20 bg-bg-dark/80 px-3.5 py-2.5 text-sm text-off-white placeholder:text-off-white/40 focus:border-accent-lime focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingLoc}
            className="cursor-pointer rounded-xl bg-accent-green px-4 py-2.5 text-sm font-bold text-bg-dark hover:bg-accent-lime disabled:opacity-60"
          >
            {addingLoc ? t('common.saving') : t('profile.addLocation')}
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {loadingLocations ? (
            <LoadingState message={t('common.loading')} />
          ) : locations.length === 0 ? (
            <EmptyState message={t('profile.noLocations')} />
          ) : (
            locations.map((loc) => (
              <div
                key={loc.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-off-white/12 bg-bg-dark/55 px-4 py-3"
              >
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 text-accent-lime" aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-semibold text-off-white">{loc.label}</p>
                    <p className="text-off-white/75">
                      {[loc.village, loc.district, loc.state, loc.pincode]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteLocation(loc.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-1.5 text-xs font-medium text-red-200 hover:bg-red-950/50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('common.delete')}
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
