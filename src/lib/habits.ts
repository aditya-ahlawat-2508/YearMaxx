import { addDays, weekDays } from './dates'

// Streak counted in days: consecutive done days ending today (or yesterday, so the streak survives until tonight).
export const dailyStreak = (dates: string[], today: string): number => {
  const done = new Set(dates)
  let cursor = done.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (done.has(cursor)) {
    streak++
    cursor = addDays(cursor, -1)
  }
  return streak
}

// Weekly target met this week, e.g. 3 of 4 days.
export const weekCount = (dates: string[], date: string): number => {
  const week = new Set(weekDays(date))
  return dates.filter((d) => week.has(d)).length
}

// Streak in weeks for habits with a weekly target: consecutive full weeks that met the target.
export const weeklyStreak = (dates: string[], perWeek: number, today: string): number => {
  let streak = 0
  // The current week counts only if it already met the target; otherwise start from last week.
  let cursor = today
  if (weekCount(dates, cursor) < perWeek) cursor = addDays(cursor, -7)
  while (weekCount(dates, cursor) >= perWeek) {
    streak++
    cursor = addDays(cursor, -7)
    if (streak > 520) break
  }
  return streak
}

export const toggleDate = (dates: string[], date: string): string[] =>
  dates.includes(date) ? dates.filter((d) => d !== date) : [...dates, date].sort()
