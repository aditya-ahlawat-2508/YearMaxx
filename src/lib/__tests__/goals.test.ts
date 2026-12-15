import { describe, expect, it } from 'vitest'
import { emptyData } from '../defaults'
import { goalProgress, monthScore, pace, yearScore, yearlyProgress } from '../goals'
import type { AppData, MonthlyGoal, YearlyGoal } from '../types'

const goal = (p: Partial<MonthlyGoal>): MonthlyGoal => ({ id: 'g', month: '2027-03', title: 'x', type: 'numeric', target: 10, current: 5, weight: 1, ...p })
const yearly = (p: Partial<YearlyGoal>): YearlyGoal => ({ id: 'y', year: 2027, title: 'y', mode: 'milestone', target: 100, weight: 1, ...p })
const withData = (p: Partial<AppData>): AppData => ({ ...emptyData(2027), ...p })

describe('month score', () => {
  it('weights goals and caps each at 100%', () => {
    const data = withData({ monthlyGoals: [goal({ id: 'a', current: 20, weight: 1 }), goal({ id: 'b', current: 0, weight: 3 })] })
    // (1 * 1 + 3 * 0) / 4
    expect(monthScore('2027-03', data)).toBeCloseTo(0.25)
  })
  it('is null when no goals are set and ignores archived goals', () => {
    expect(monthScore('2027-03', withData({}))).toBeNull()
    expect(monthScore('2027-03', withData({ monthlyGoals: [goal({ archived: true })] }))).toBeNull()
  })
})

describe('checklist goals', () => {
  it('follow their linked tasks', () => {
    const data = withData({
      monthlyGoals: [goal({ id: 'c', type: 'checklist' })],
      tasks: [
        { id: 't1', title: 'a', date: '2027-03-01', priority: 2, done: true, goalId: 'c' },
        { id: 't2', title: 'b', date: '2027-03-02', priority: 2, done: false, goalId: 'c' },
      ],
    })
    expect(goalProgress(data.monthlyGoals[0], data)).toBe(0.5)
  })
})

describe('habit and finance goals', () => {
  it('count habit days and savings inside the month', () => {
    const data = withData({
      habitLogs: { h: ['2027-03-01', '2027-03-02', '2027-04-01'] },
      txns: [
        { id: 'a', date: '2027-03-05', amount: 500, kind: 'saving', category: 'Savings', accountId: 'x' },
        { id: 'b', date: '2027-03-06', amount: 300, kind: 'expense', category: 'Food', accountId: 'x' },
      ],
      monthlyGoals: [
        goal({ id: 'h', type: 'habit', habitId: 'h', target: 4 }),
        goal({ id: 'f', type: 'finance', financeKind: 'saved', target: 1000 }),
      ],
    })
    expect(goalProgress(data.monthlyGoals[0], data)).toBe(0.5)
    expect(goalProgress(data.monthlyGoals[1], data)).toBe(0.5)
  })
})

describe('yearly goals', () => {
  const monthly = [goal({ id: 'a', yearlyId: 'y', current: 5, target: 10 }), goal({ id: 'b', yearlyId: 'y', month: '2027-04', current: 10, target: 10 })]
  it('milestone mode averages linked monthly goals', () => {
    const data = withData({ yearlyGoals: [yearly({})], monthlyGoals: monthly })
    expect(yearlyProgress(data.yearlyGoals[0], data)).toBeCloseTo(0.75)
  })
  it('sum mode adds contributions against the yearly target', () => {
    const data = withData({ yearlyGoals: [yearly({ mode: 'sum', target: 60 })], monthlyGoals: monthly })
    expect(yearlyProgress(data.yearlyGoals[0], data)).toBeCloseTo(0.25)
  })
  it('year score ignores monthly goals with no yearly parent', () => {
    const data = withData({ yearlyGoals: [yearly({})], monthlyGoals: [...monthly, goal({ id: 'orphan', current: 0 })] })
    expect(yearScore(2027, data)).toBeCloseTo(0.75)
  })
})

describe('pace', () => {
  it('compares progress with the share of the year gone', () => {
    expect(pace(0.5, 0.3)).toBe('ahead')
    expect(pace(0.32, 0.3)).toBe('on-track')
    expect(pace(0.1, 0.3)).toBe('behind')
    expect(pace(null, 0.3)).toBe('no-goals')
  })
})
