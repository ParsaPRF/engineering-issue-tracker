import { useState } from 'react'
import { Icon } from './ui/Icon'
import { useTranslation } from 'react-i18next'

const root = document.documentElement
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')

function themeLabel(appearance: string | undefined) {
  if (appearance === 'system') return 'System'
  return appearance === 'dark' ? 'Dark' : 'Light'
}

function applyTheme() {
  const preference = root.dataset.appearance ?? 'system'
  const systemAppearance = systemTheme.matches ? 'dark' : 'light'
  root.dataset.theme = preference === 'system' ? systemAppearance : preference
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
  const nextLanguage = persian ? 'en' : 'fa'
  const themeIcon = appearance === 'dark' || appearance === 'light' ? appearance : 'system'

  return (
    <div className="display-settings">
      <button
        type="button"
        lang={nextLanguage}
        title={persian ? 'English' : 'فارسی'}
        aria-label={persian ? 'Switch to English' : 'تغییر زبان به فارسی'}
        onClick={() => {
          save('tracker.language', nextLanguage)
          void i18n.changeLanguage(nextLanguage)
        }}
      >
        <Icon name="globe" size={17} />
        {persian ? 'EN' : 'فارسی'}
      </button>
      <label title={t('Theme')}>
        <Icon name={themeIcon} size={17} />
        <span aria-hidden="true">{t(themeLabel(appearance))}</span>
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
