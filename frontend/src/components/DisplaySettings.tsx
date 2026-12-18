import { useState } from 'react'
import { useTranslation } from 'react-i18next'

const root = document.documentElement
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

function applyTheme() {
  const preference = root.dataset.appearance ?? 'system'
  root.dataset.theme = preference === 'system' ? (systemTheme.matches ? 'dark' : 'light') : preference
  root.style.colorScheme = root.dataset.theme
}
systemTheme.addEventListener('change', applyTheme)
applyTheme()

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The current page still supports both controls if storage is disabled.
  }
}

export function DisplaySettings() {
  const { t, i18n } = useTranslation()
  const [appearance, setAppearance] = useState(root.dataset.appearance)
  const persian = i18n.language === 'fa'

  return (
    <div className="display-settings">
      <button
        type="button"
        lang={persian ? 'en' : 'fa'}
        title={persian ? 'English' : 'فارسی'}
        aria-label={persian ? 'Switch to English' : 'تغییر زبان به فارسی'}
        onClick={() => {
          const language = persian ? 'en' : 'fa'
          save('tracker.language', language)
          void i18n.changeLanguage(language)
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <path d="M3 12h18" />
        </svg>
        {persian ? 'EN' : 'فارسی'}
      </button>
      <label title={t('Theme')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {appearance === 'system' ? (
            <path d="M3 4h18v13H3z M12 17v3 M8 20h8" />
          ) : appearance === 'dark' ? (
            <path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </>
          )}
        </svg>
        <span aria-hidden="true">{appearance === 'system' ? t('System') : appearance === 'dark' ? t('Dark') : t('Light')}</span>
        <select
          aria-label={t('Theme')}
          value={appearance}
          onChange={(event) => {
            const value = event.target.value
            root.dataset.appearance = value
            applyTheme()
            setAppearance(value)
            save('tracker.appearance', value)
          }}
        >
          <option value="system">{t('System')}</option>
          <option value="light">{t('Light')}</option>
          <option value="dark">{t('Dark')}</option>
        </select>
      </label>
    </div>
  )
}
