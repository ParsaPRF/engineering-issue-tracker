import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fa from './fa.json'

// English source phrases double as fallback keys. Never translate user-provided text.
void i18n.use(initReactI18next).init({
  resources: { en: { translation: {} }, fa: { translation: fa } },
  lng: document.documentElement.lang,
  fallbackLng: 'en',
  supportedLngs: ['en', 'fa'],
  nsSeparator: false,
  keySeparator: false,
  interpolation: { escapeValue: false }, // React escapes text when rendering.
  initAsync: false,
})

const root = document.documentElement
function applyLanguage(language: string) {
  root.lang = language
  root.dir = i18n.dir(language)
  document.title = i18n.t('Eng Tracker')
}
applyLanguage(i18n.language)
i18n.on('languageChanged', applyLanguage)

export function locale() {
  return i18n.language === 'fa' ? 'fa-IR-u-ca-gregory' : 'en'
}

export function formatNumber(value: number) {
  return value.toLocaleString(locale(), { useGrouping: false })
}

// Only translate recognised server messages. Unrecognised responses stay intact.
export function messageText(message: string) {
  return i18n.language === 'fa' && Object.hasOwn(fa, message)
    ? fa[message as keyof typeof fa]
    : message
}
