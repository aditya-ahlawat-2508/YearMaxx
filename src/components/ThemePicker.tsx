import { THEMES, findTheme } from '../lib/theme'
import { getData, setData, useData } from '../lib/store'
import { setSettings } from '../lib/actions'
import { LIMITS } from '../lib/plan'
import { openPaywall } from '../lib/ui'

// One tap changes the whole app. Locked themes open the paywall instead.
export const ThemePicker = () => {
  const { settings } = useData()
  const allowed = LIMITS[settings.plan].themes === 'all'
  const pick = (id: string, free: boolean) => {
    if (!free && !allowed) {
      openPaywall('Free includes four themes. The lifetime plan unlocks all 32.')
      return
    }
    setData(setSettings(getData(), { themeId: id }))
  }
  return (
    <div className="themes">
      {THEMES.map((t) => {
        const locked = !t.free && !allowed
        const on = settings.themeId === t.id
        return (
          <button key={t.id} className={`theme ${on ? 'on' : ''}`} onClick={() => pick(t.id, t.free)} aria-pressed={on} aria-label={`${t.name}${locked ? ', locked' : ''}`}>
            <span className="swatch" style={{ background: t.bg, borderColor: t.text }}>
              <i style={{ background: t.accent }} />
              <i style={{ background: findTheme(t.id).text, opacity: 0.8 }} />
            </span>
            <span className="theme-name">{t.name}{locked ? ' 🔒' : ''}</span>
            <span className="muted small">{t.mood}</span>
          </button>
        )
      })}
    </div>
  )
}
