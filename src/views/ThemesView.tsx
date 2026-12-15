import { useRef } from 'react'
import { Card } from '../components/charts'
import { ThemePicker } from '../components/ThemePicker'
import { SettingsExtras } from '../components/SettingsExtras'
import { FONT_PAIRS, type FontPair } from '../lib/theme'
import { getData, setData, useData } from '../lib/store'
import { setSettings } from '../lib/actions'
import { emptyData } from '../lib/defaults'
import { buildSample } from '../lib/sample'
import { CURRENCIES } from '../lib/format'
import { LIFETIME_PRICE_INR } from '../lib/plan'
import { openPaywall, showToast } from '../lib/ui'
import { money } from '../lib/format'
import type { AppData } from '../lib/types'

export const ThemesView = () => {
  const data = useData()
  const { settings } = data
  const fileRef = useRef<HTMLInputElement>(null)

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'yearmaxx-backup.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const importJson = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<AppData>
      if (!parsed.settings || !Array.isArray(parsed.tasks)) throw new Error('not a backup')
      setData({ ...emptyData(settings.year), ...parsed, settings: { ...emptyData(settings.year).settings, ...parsed.settings } })
      showToast('Backup restored.')
    } catch {
      showToast('That file is not a YearMaxx backup.')
    }
  }

  const clearAll = () => {
    if (!window.confirm('Delete every task, goal and transaction on this device? This cannot be undone.')) return
    const fresh = emptyData(settings.year)
    setData({ ...fresh, settings: { ...fresh.settings, themeId: settings.themeId, font: settings.font, density: settings.density, currency: settings.currency, plan: settings.plan, onboarded: true } })
  }

  const loadSample = (setup: 'student' | 'creator' | 'freelancer') => {
    if (!window.confirm('Replace everything with sample data?')) return
    const s = buildSample(setup)
    setData({ ...s, settings: { ...s.settings, themeId: settings.themeId, font: settings.font, density: settings.density, plan: settings.plan, currency: settings.currency } })
  }

  return (
    <div className="page">
      <h1>Themes and settings</h1>
      <Card title="Theme">
        <ThemePicker />
      </Card>
      <div className="grid-2">
        <Card title="Type and spacing">
          <label className="field">Font pair
            <select className="input" value={settings.font} onChange={(e) => setData(setSettings(getData(), { font: e.target.value as FontPair }))}>
              {Object.entries(FONT_PAIRS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label className="field">Density
            <select className="input" value={settings.density} onChange={(e) => setData(setSettings(getData(), { density: e.target.value as 'comfortable' | 'compact' }))}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </label>
          <label className="field">Currency
            <select className="input" value={settings.currency} onChange={(e) => setData(setSettings(getData(), { currency: e.target.value }))}>
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </Card>
        <Card title="Plan">
          {settings.plan === 'lifetime' ? (
            <p>You have lifetime access. Thank you.</p>
          ) : (
            <>
              <p>Free plan: 4 themes, 3 goals per month and per year, 100 transactions, 5 voice captures a month.</p>
              <button className="btn" onClick={() => openPaywall('Lifetime access removes every limit with one payment.')}>See lifetime access, {money(LIFETIME_PRICE_INR, 'INR')}</button>
            </>
          )}
        </Card>
      </div>
      <SettingsExtras />
      <Card title="Data">
        <p className="muted small">Everything is stored on this device. Export a backup to move it or keep it safe.</p>
        <div className="row wrap">
          <button className="btn ghost" onClick={exportJson}>Export backup</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Restore backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          <button className="btn ghost" onClick={() => loadSample('student')}>Sample: student</button>
          <button className="btn ghost" onClick={() => loadSample('creator')}>Sample: creator</button>
          <button className="btn ghost" onClick={() => loadSample('freelancer')}>Sample: freelancer</button>
          <button className="btn danger" onClick={clearAll}>Clear all data</button>
        </div>
      </Card>
    </div>
  )
}
