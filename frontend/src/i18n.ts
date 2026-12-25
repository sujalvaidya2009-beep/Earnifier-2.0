import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en/common.json'
import hi from './locales/hi/common.json'
import mr from './locales/mr/common.json'
import type { SupportedLanguage } from './types/auth'

const STORAGE_KEY = 'earnifier_lang'
const SUPPORTED_LANGUAGES: SupportedLanguage[] = ['en', 'hi', 'mr']

function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return 'en'
  }
  const saved = window.localStorage.getItem(STORAGE_KEY)
  if (saved && SUPPORTED_LANGUAGES.includes(saved as SupportedLanguage)) {
    return saved as SupportedLanguage
  }
  return 'en'
}

export function setAppLanguage(lang: SupportedLanguage) {
  if (typeof window !== 'undefined') {
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(STORAGE_KEY, lang)
    }
    document.documentElement.lang = lang
  }
  return i18n.changeLanguage(lang)
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    mr: { translation: mr },
  },
  lng: getInitialLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

if (typeof document !== 'undefined') {
  document.documentElement.lang = i18n.language
}

export default i18n
