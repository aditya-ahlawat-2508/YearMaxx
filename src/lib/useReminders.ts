import { useEffect } from 'react'
import { getData, setData } from './store'
import { dueReminder } from './reminders'
import { setReminders } from './actions'
import { ymd } from './dates'

// Checks once a minute while the app is open. Without a server, a closed app cannot notify you.
export const useReminders = () => {
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const r = dueReminder(getData(), now)
      if (!r) return
      if ('Notification' in window && Notification.permission === 'granted') new Notification(r.title, { body: r.body })
      setData(setReminders(getData(), { lastFired: ymd(now) }))
    }
    tick()
    const timer = setInterval(tick, 60_000)
    return () => clearInterval(timer)
  }, [])
}
