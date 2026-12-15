import type { AppData } from './types'
import { addDays, monthLabel, weekDays } from './dates'
import { goalProgress, monthScore, yearScore } from './goals'
import { dailyStreak } from './habits'
import { monthSummary } from './finance'

export type PeriodStats = {
  days: string[]
  tasksDone: number
  tasksTotal: number
  habitCheckIns: number
  habitCheckInsPossible: number
  bestStreak: { name: string; days: number } | null
  income: number
  spent: number
  saved: number
  moodAvg: number | null
  journalDays: number
  goalScore: number | null // month reviews only
}

const monthDays = (month: string): string[] => {
  const out: string[] = []
  for (let d = 1; d <= 31; d++) {
    const date = `${month}-${String(d).padStart(2, '0')}`
    if (new Date(`${date}T00:00:00`).getMonth() + 1 === Number(month.slice(5, 7))) out.push(date)
  }
  return out
}

// A period is a week (any date inside it, Monday first) or a month key.
export const periodStats = (data: AppData, kind: 'week' | 'month', key: string, today: string): PeriodStats => {
  const days = kind === 'week' ? weekDays(key) : monthDays(key)
  const inRange = new Set(days)
  const tasks = data.tasks.filter((t) => inRange.has(t.date))

  const habits = data.habits.filter((h) => !h.archived)
  const habitCheckIns = habits.reduce((n, h) => n + (data.habitLogs[h.id] ?? []).filter((d) => inRange.has(d)).length, 0)
  const pastDays = days.filter((d) => d <= today).length
  const habitCheckInsPossible = habits.length * pastDays

  let bestStreak: PeriodStats['bestStreak'] = null
  for (const h of habits) {
    const streak = dailyStreak(data.habitLogs[h.id] ?? [], today)
    if (streak > 0 && (!bestStreak || streak > bestStreak.days)) bestStreak = { name: h.name, days: streak }
  }

  let income = 0, spent = 0, saved = 0
  if (kind === 'month') {
    const s = monthSummary(data.txns, key)
    income = s.income
    spent = s.expense
    saved = s.saved
  } else {
    for (const t of data.txns) {
      if (!inRange.has(t.date)) continue
      if (t.kind === 'income') income += t.amount
      else if (t.kind === 'expense') spent += t.amount
      else saved += t.amount
    }
  }

  const notes = days.map((d) => data.dayNotes[d]).filter(Boolean)
  const moods = notes.map((n) => n.mood).filter((m): m is 1 | 2 | 3 | 4 | 5 => m !== undefined)

  return {
    days,
    tasksDone: tasks.filter((t) => t.done).length,
    tasksTotal: tasks.length,
    habitCheckIns,
    habitCheckInsPossible,
    bestStreak,
    income,
    spent,
    saved,
    moodAvg: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    journalDays: notes.filter((n) => (n.note ?? '').trim()).length,
    goalScore: kind === 'month' ? monthScore(key, data) : null,
  }
}

// Plain sentences written from the numbers. No AI model: the same data always gives the same text.
export const summaryLines = (s: PeriodStats, kind: 'week' | 'month', key: string, money: (n: number) => string): string[] => {
  const lines: string[] = []
  const name = kind === 'week' ? 'This week' : monthLabel(key)

  if (s.tasksTotal === 0) lines.push(`${name} had no tasks planned.`)
  else {
    const rate = Math.round((s.tasksDone / s.tasksTotal) * 100)
    lines.push(`${name}: ${s.tasksDone} of ${s.tasksTotal} tasks done (${rate}%).`)
  }

  if (s.habitCheckInsPossible > 0) {
    const rate = Math.round((s.habitCheckIns / s.habitCheckInsPossible) * 100)
    lines.push(`Habits were ticked ${s.habitCheckIns} times, ${rate}% of what was possible.`)
  }
  if (s.bestStreak) lines.push(`Longest running streak: ${s.bestStreak.name}, ${s.bestStreak.days} ${s.bestStreak.days === 1 ? 'day' : 'days'}.`)
  if (s.goalScore !== null) lines.push(`Monthly goals stand at ${Math.round(s.goalScore * 100)}%.`)

  if (s.income > 0 || s.spent > 0 || s.saved > 0) {
    lines.push(`Money: ${money(s.income)} in, ${money(s.spent)} out, ${money(s.saved)} saved.`)
    if (s.income > 0) lines.push(`You kept ${Math.round(((s.income - s.spent) / s.income) * 100)}% of what came in.`)
  }
  if (s.moodAvg !== null) lines.push(`Average mood ${s.moodAvg.toFixed(1)} out of 5 across ${s.journalDays} journal ${s.journalDays === 1 ? 'day' : 'days'}.`)
  return lines
}

export const weekKey = (date: string) => `w:${weekDays(date)[0]}`
export const monthReviewKey = (month: string) => `m:${month}`
export const shiftWeek = (date: string, n: number) => addDays(date, n * 7)

/* ---------- whole year, for the year-in-review card and the report ---------- */

export type YearStats = {
  year: number
  score: number | null
  goalsDone: number
  goalsTotal: number
  tasksDone: number
  habitCheckIns: number
  bestHabit: { name: string; days: number } | null
  journalDays: number
  bestMonth: { month: string; score: number } | null
}

export const longestRun = (dates: string[]): number => {
  const sorted = [...new Set(dates)].sort()
  let best = 0, run = 0, prev = ''
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export const yearStats = (data: AppData, year: number): YearStats => {
  const prefix = `${year}-`
  const monthly = data.monthlyGoals.filter((g) => g.month.startsWith(prefix) && !g.archived)

  let bestHabit: YearStats['bestHabit'] = null
  let habitCheckIns = 0
  for (const h of data.habits) {
    const dates = (data.habitLogs[h.id] ?? []).filter((d) => d.startsWith(prefix))
    habitCheckIns += dates.length
    const run = longestRun(dates)
    if (run > 0 && (!bestHabit || run > bestHabit.days)) bestHabit = { name: h.name, days: run }
  }

  let bestMonth: YearStats['bestMonth'] = null
  for (let m = 1; m <= 12; m++) {
    const month = `${year}-${String(m).padStart(2, '0')}`
    const score = monthScore(month, data)
    if (score !== null && (!bestMonth || score > bestMonth.score)) bestMonth = { month, score }
  }

  return {
    year,
    score: yearScore(year, data),
    goalsDone: monthly.filter((g) => goalProgress(g, data) >= 1).length,
    goalsTotal: monthly.length,
    tasksDone: data.tasks.filter((t) => t.done && t.date.startsWith(prefix)).length,
    habitCheckIns,
    bestHabit,
    journalDays: Object.entries(data.dayNotes).filter(([d, n]) => d.startsWith(prefix) && (n.note ?? '').trim()).length,
    bestMonth,
  }
}
