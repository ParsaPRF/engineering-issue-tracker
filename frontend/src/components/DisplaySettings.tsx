import { useState } from 'react'
import { Icon } from './ui/Icon'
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
        <Icon name="globe" size={17} />
        {persian ? 'EN' : 'فارسی'}
      </button>
      <label title={t('Theme')}>
        <Icon name={appearance === 'dark' || appearance === 'light' ? appearance : 'system'} size={17} />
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
