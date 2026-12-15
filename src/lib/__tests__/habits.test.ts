import { describe, expect, it } from 'vitest'
import { dailyStreak, toggleDate, weekCount, weeklyStreak } from '../habits'

describe('daily streak', () => {
  it('counts consecutive days ending today', () => {
    expect(dailyStreak(['2027-03-08', '2027-03-09', '2027-03-10'], '2027-03-10')).toBe(3)
  })
  it('survives until tonight when today is not yet ticked', () => {
    expect(dailyStreak(['2027-03-08', '2027-03-09'], '2027-03-10')).toBe(2)
  })
  it('breaks after a missed day', () => {
    expect(dailyStreak(['2027-03-07', '2027-03-08'], '2027-03-10')).toBe(0)
  })
})

describe('weekly streak', () => {
  // 2027-03-08 is a Monday.
  it('counts weeks that met the target', () => {
    const dates = ['2027-03-01', '2027-03-02', '2027-03-08', '2027-03-09']
    expect(weekCount(dates, '2027-03-10')).toBe(2)
    expect(weeklyStreak(dates, 2, '2027-03-10')).toBe(2)
  })
  it('does not count a current week that is still short', () => {
    const dates = ['2027-03-01', '2027-03-02', '2027-03-08']
    expect(weeklyStreak(dates, 2, '2027-03-10')).toBe(1)
  })
})

describe('toggleDate', () => {
  it('adds then removes a date', () => {
    const once = toggleDate([], '2027-03-01')
    expect(once).toEqual(['2027-03-01'])
    expect(toggleDate(once, '2027-03-01')).toEqual([])
  })
})
