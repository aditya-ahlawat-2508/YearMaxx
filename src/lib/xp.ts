import type { AppData } from './types'
import { goalProgress, monthScore } from './goals'
import { longestRun } from './review'
import { monthSummary } from './finance'

// XP is worked out from your data every time, so nothing needs saving and nothing can drift.
export const XP_RULES = {
  task: 10,
  habitCheckIn: 5,
  monthlyGoalDone: 50,
  journalDay: 5,
  review: 20,
  dealWon: 25,
}

export const xpTotal = (d: AppData): number =>
  d.tasks.filter((t) => t.done).length * XP_RULES.task +
  Object.values(d.habitLogs).reduce((n, dates) => n + dates.length, 0) * XP_RULES.habitCheckIn +
  d.monthlyGoals.filter((g) => !g.archived && goalProgress(g, d) >= 1).length * XP_RULES.monthlyGoalDone +
  Object.values(d.dayNotes).filter((n) => (n.note ?? '').trim()).length * XP_RULES.journalDay +
  Object.values(d.reviews).filter((r) => (r.wins ?? r.lessons ?? r.next ?? '').trim()).length * XP_RULES.review +
  d.deals.filter((x) => x.stage === 'won').length * XP_RULES.dealWon

// Level n starts at 50 * (n-1)^2 XP: 0, 50, 200, 450, 800 ...
export const levelFor = (xp: number) => {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1
  const start = 50 * (level - 1) ** 2
  const next = 50 * level ** 2
  return { level, start, next, ratio: (xp - start) / (next - start) }
}

export type Badge = { id: string; label: string; hint: string; earned: boolean }

const months = (d: AppData): string[] => [...new Set(d.monthlyGoals.map((g) => g.month))]

export const badges = (d: AppData): Badge[] => {
  const done = d.tasks.filter((t) => t.done).length
  const longest = Math.max(0, ...Object.values(d.habitLogs).map(longestRun))
  const journalDays = Object.values(d.dayNotes).filter((n) => (n.note ?? '').trim()).length
  const goodMonth = months(d).some((m) => (monthScore(m, d) ?? 0) >= 0.8)
  const saverMonth = [...new Set(d.txns.map((t) => t.date.slice(0, 7)))].some((m) => (monthSummary(d.txns, m).savingsRate ?? 0) >= 0.2)
  return [
    { id: 'first-tick', label: 'First tick', hint: 'Finish your first task', earned: done >= 1 },
    { id: 'ten', label: 'Ten down', hint: 'Finish 10 tasks', earned: done >= 10 },
    { id: 'hundred', label: 'Century', hint: 'Finish 100 tasks', earned: done >= 100 },
    { id: 'streak7', label: 'One week streak', hint: 'Keep a habit going 7 days in a row', earned: longest >= 7 },
    { id: 'streak30', label: 'Thirty days', hint: 'Keep a habit going 30 days in a row', earned: longest >= 30 },
    { id: 'goal', label: 'Goal getter', hint: 'Complete a monthly goal', earned: d.monthlyGoals.some((g) => goalProgress(g, d) >= 1) },
    { id: 'month80', label: 'Strong month', hint: 'Reach 80% on a month', earned: goodMonth },
    { id: 'saver', label: 'Saver', hint: 'Save 20% of income in a month', earned: saverMonth },
    { id: 'journal', label: 'Reflective', hint: 'Write 7 journal days', earned: journalDays >= 7 },
    { id: 'reviewer', label: 'Weekly ritual', hint: 'Write a review', earned: Object.values(d.reviews).some((r) => (r.wins ?? r.lessons ?? r.next ?? '').trim()) },
    { id: 'closer', label: 'Closer', hint: 'Win a deal', earned: d.deals.some((x) => x.stage === 'won') },
    { id: 'paid', label: 'Paid', hint: 'Mark an invoice paid', earned: d.invoices.some((i) => i.status === 'paid') },
  ]
}
