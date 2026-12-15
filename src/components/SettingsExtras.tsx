import { Card } from './charts'
import { getData, setData, useData } from '../lib/store'
import { setReminders, setSettings } from '../lib/actions'
import { buildIcs, calendarEvents } from '../lib/ics'
import { showToast } from '../lib/ui'

const stamp = () => new Date().toISOString().replaceAll(/[-:]/g, '').slice(0, 15) + 'Z'

export const SettingsExtras = () => {
  const data = useData()
  const r = data.settings.reminders
  const supported = 'Notification' in window

  const toggle = async (enabled: boolean) => {
    if (enabled && supported && Notification.permission === 'default') await Notification.requestPermission()
    if (enabled && (!supported || Notification.permission === 'denied')) {
      showToast('Notifications are blocked in this browser. Allow them in the site settings first.')
      return
    }
    setData(setReminders(getData(), { enabled, lastFired: undefined }))
  }

  const exportCalendar = () => {
    const count = calendarEvents(getData()).length
    if (count === 0) return showToast('Nothing to export: no open tasks, deadlines or sent invoices.')
    const blob = new Blob([buildIcs(getData(), stamp())], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'yearmaxx-calendar.ics'
    a.click()
    URL.revokeObjectURL(url)
    showToast(`Exported ${count} events.`)
  }

  return (
    <>
      <Card title="Reminders">
        <label className="row"><input type="checkbox" checked={r.enabled} onChange={(e) => toggle(e.target.checked)} /> Remind me once a day</label>
        <div className="row wrap">
          <label className="field">Time<input className="input narrow" type="time" value={r.time} onChange={(e) => setData(setReminders(getData(), { time: e.target.value || '09:00', lastFired: undefined }))} /></label>
          <label className="row"><input type="checkbox" checked={r.habits} onChange={(e) => setData(setReminders(getData(), { habits: e.target.checked }))} /> Habits</label>
          <label className="row"><input type="checkbox" checked={r.deadlines} onChange={(e) => setData(setReminders(getData(), { deadlines: e.target.checked }))} /> Deadlines</label>
        </div>
        <p className="muted small">Reminders appear while YearMaxx is open in a tab or window. Email and push reminders when the app is closed need accounts and a server, which are not built yet.</p>
      </Card>
      <Card title="Business and calendar">
        <label className="field">Name on invoices
          <input className="input" value={data.settings.businessName} placeholder="Your name or business" onChange={(e) => setData(setSettings(getData(), { businessName: e.target.value }))} />
        </label>
        <div className="row wrap">
          <button className="btn ghost" onClick={exportCalendar}>Export calendar file (.ics)</button>
        </div>
        <p className="muted small">The file holds open tasks, deadlines and invoices you have sent. Import it into Google, Apple or Outlook Calendar. It is a one-time copy, not a live sync.</p>
      </Card>
    </>
  )
}
