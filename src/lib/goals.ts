import type { AppData, MonthlyGoal, YearlyGoal } from './types'
import { daysInMonth, monthKey } from './dates'

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

// Where a goal's current value comes from, resolved from tasks, habits and finance.
export const goalCurrent = (goal: MonthlyGoal, data: AppData): number => {
  if (goal.type === 'habit' && goal.habitId) {
    const dates = data.habitLogs[goal.habitId] ?? []
    return dates.filter((d) => monthKey(d) === goal.month).length
  }
  if (goal.type === 'finance') {
    const inMonth = data.txns.filter((t) => monthKey(t.date) === goal.month)
    const kind = goal.financeKind === 'income' ? 'income' : 'saving'
    return inMonth.filter((t) => t.kind === kind).reduce((sum, t) => sum + t.amount, 0)
  }
  if (goal.type === 'checklist') {
    const linked = data.tasks.filter((t) => t.goalId === goal.id)
    if (linked.length > 0) return linked.filter((t) => t.done).length
  }
  return goal.current
}

// A checklist goal with linked tasks is finished when all of them are ticked.
export const goalTarget = (goal: MonthlyGoal, data: AppData): number => {
  if (goal.type === 'checklist') {
    const linked = data.tasks.filter((t) => t.goalId === goal.id).length
    return linked > 0 ? linked : 1
  }
  return goal.target
}

// Progress from 0 to 1.
export const goalProgress = (goal: MonthlyGoal, data: AppData): number => {
  const target = goalTarget(goal, data)
  if (target <= 0) return 0
  return clamp01(goalCurrent(goal, data) / target)
}

// P_month = sum(w * min(1, c / t)) / sum(w) over the month's active goals.
export const monthScore = (month: string, data: AppData): number | null => {
  const goals = data.monthlyGoals.filter((g) => g.month === month && !g.archived)
  const totalWeight = goals.reduce((s, g) => s + g.weight, 0)
  if (goals.length === 0 || totalWeight === 0) return null
  return goals.reduce((s, g) => s + g.weight * goalProgress(g, data), 0) / totalWeight
}

// Progress of one yearly goal. Sum mode adds up contributions; milestone mode averages linked goals.
export const yearlyProgress = (yg: YearlyGoal, data: AppData): number => {
  const linked = data.monthlyGoals.filter((g) => g.yearlyId === yg.id && !g.archived)
  if (linked.length === 0) return 0
  if (yg.mode === 'sum') {
    if (yg.target <= 0) return 0
    const total = linked.reduce((s, g) => s + goalCurrent(g, data), 0)
    return clamp01(total / yg.target)
  }
  const weight = linked.reduce((s, g) => s + g.weight, 0)
  return weight === 0 ? 0 : linked.reduce((s, g) => s + g.weight * goalProgress(g, data), 0) / weight
}

// P_year = sum(W * P) / sum(W). Monthly goals without a yearly parent count in the month, not here.
export const yearScore = (year: number, data: AppData): number | null => {
  const goals = data.yearlyGoals.filter((g) => g.year === year && !g.archived)
  const totalWeight = goals.reduce((s, g) => s + g.weight, 0)
  if (goals.length === 0 || totalWeight === 0) return null
  return goals.reduce((s, g) => s + g.weight * yearlyProgress(g, data), 0) / totalWeight
}

// Twelve values for the bar chart; null means no goals were set that month.
export const monthlyBars = (year: number, data: AppData): (number | null)[] =>
  Array.from({ length: 12 }, (_, i) => monthScore(`${year}-${String(i + 1).padStart(2, '0')}`, data))

export type Pace = 'ahead' | 'on-track' | 'behind' | 'no-goals'

// Compare actual progress with the share of the year that has passed.
export const pace = (actual: number | null, elapsed: number): Pace => {
  if (actual === null) return 'no-goals'
  if (actual >= elapsed + 0.05) return 'ahead'
  if (actual >= elapsed - 0.05) return 'on-track'
  return 'behind'
}

// How many days of a month a habit goal can still reach its target.
export const habitDaysLeft = (month: string, today: string): number =>
  monthKey(today) === month ? daysInMonth(month) - Number(today.slice(8)) + 1 : monthKey(today) < month ? daysInMonth(month) : 0
