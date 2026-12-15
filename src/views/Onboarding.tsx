import { getData, setData } from '../lib/store'
import { setSettings } from '../lib/actions'
import { buildSample } from '../lib/sample'
import { ThemePicker } from '../components/ThemePicker'
import { openPaywall, useUi, closePaywall } from '../lib/ui'
import { Paywall } from '../components/Paywall'

const SETUPS = [
  { id: 'student' as const, title: 'Student', text: 'Study habits, an allowance budget and a laptop fund.' },
  { id: 'creator' as const, title: 'Creator', text: 'Posting habits, brand income and content goals.' },
  { id: 'freelancer' as const, title: 'Freelancer', text: 'Client goals, invoices and a retainer budget.' },
]

export const Onboarding = () => {
  const ui = useUi()
  const start = (setup: 'student' | 'creator' | 'freelancer' | 'blank') => {
    const current = getData()
    if (setup === 'blank') {
      setData(setSettings(current, { onboarded: true, setup }))
      return
    }
    // Keep the look the person already picked while loading the sample setup.
    const sample = buildSample(setup)
    setData({ ...sample, settings: { ...sample.settings, themeId: current.settings.themeId, plan: current.settings.plan } })
  }
  return (
    <div className="onboard">
      <h1>YearMaxx</h1>
      <p className="lead">Max out your year. Plan it, track it, and watch your goal rings fill.</p>

      <h2>1. Pick a look</h2>
      <p className="muted small">Tap any theme and the whole page changes. Four are free; <button className="link" onClick={() => openPaywall('Free includes four themes. The lifetime plan unlocks all 32.')}>unlock all 32</button>.</p>
      <ThemePicker />

      <h2>2. Pick a setup</h2>
      <p className="muted small">Each setup starts you with sample habits, goals and money entries, so you see the real screens on day one. Clear them any time in Themes → Data.</p>
      <div className="setups">
        {SETUPS.map((s) => (
          <button key={s.id} className="card setup" onClick={() => start(s.id)}>
            <h3>{s.title}</h3>
            <p className="muted">{s.text}</p>
          </button>
        ))}
        <button className="card setup" onClick={() => start('blank')}>
          <h3>Start blank</h3>
          <p className="muted">An empty planner. You add everything.</p>
        </button>
      </div>
      {ui.paywall && <Paywall reason={ui.paywall} onClose={closePaywall} />}
    </div>
  )
}
