import type { AppData } from './types'
import { ymd } from './dates'
import { deadlineState } from './business'

export type Reminder = { title: string; body: string }

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

// What to say right now, if anything. Fires once per day, at or after the chosen time.
export const dueReminder = (d: AppData, now: Date): Reminder | null => {
  const r = d.settings.reminders
  const today = ymd(now)
  if (!r.enabled || r.lastFired === today) return null
  if (now.getHours() * 60 + now.getMinutes() < toMinutes(r.time)) return null

  const parts: string[] = []
  if (r.habits) {
    const open = d.habits.filter((h) => !h.archived && !(d.habitLogs[h.id] ?? []).includes(today)).length
    if (open > 0) parts.push(`${open} ${open === 1 ? 'habit' : 'habits'} still to tick`)
  }
  const openTasks = d.tasks.filter((t) => t.date === today && !t.done).length
  if (openTasks > 0) parts.push(`${openTasks} ${openTasks === 1 ? 'task' : 'tasks'} today`)
  if (r.deadlines) {
    const urgent = d.deadlines.filter((x) => ['overdue', 'today'].includes(deadlineState(x.done, x.due, today))).length
    if (urgent > 0) parts.push(`${urgent} ${urgent === 1 ? 'deadline' : 'deadlines'} due or overdue`)
  }
  return parts.length ? { title: 'YearMaxx', body: parts.join(' · ') } : null
}
