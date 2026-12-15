import { describe, expect, it } from 'vitest'
import { emptyData } from '../defaults'
import { addDeal, addDeadline, addInvoice, moveDeal, setInvoiceStatus, toggleTask, addTask, setDayNote, setReminders } from '../actions'
import { deadlineState, pipelineValue, revenueBySource, winRate, wonValue } from '../business'
import { invoiceTotals, nextInvoiceNumber, cleanItems } from '../invoice'
import { longestRun, periodStats, summaryLines, yearStats } from '../review'
import { badges, levelFor, xpTotal } from '../xp'
import { buildIcs } from '../ics'
import { dueReminder } from '../reminders'

const today = '2027-03-10' // a Wednesday
const base = () => emptyData(2027)

describe('deals', () => {
  it('counts open pipeline, wins by period and source, and win rate', () => {
    let d = base()
    d = addDeal(d, { brand: 'A', title: 'x', value: 100, source: 'Brand deal' }, today)
    d = addDeal(d, { brand: 'B', title: 'y', value: 300, source: 'Client work' }, today)
    d = addDeal(d, { brand: 'C', title: 'z', value: 50, source: 'Brand deal' }, today)
    const [a, b, c] = d.deals.map((x) => x.id)
    d = moveDeal(d, a, 'won', today)
    d = moveDeal(d, c, 'lost', today)
    expect(pipelineValue(d.deals)).toBe(300)
    expect(wonValue(d.deals, '2027-03')).toBe(100)
    expect(wonValue(d.deals, '2027-04')).toBe(0)
    expect(revenueBySource(d.deals, '2027')).toEqual([{ source: 'Brand deal', value: 100 }])
    expect(winRate(d.deals)).toBe(0.5)
    d = moveDeal(d, a, 'talking', today)
    expect(d.deals.find((x) => x.id === a)?.closedOn).toBeUndefined()
    expect(b).toBeTruthy()
  })
  it('labels deadlines', () => {
    expect(deadlineState(true, '2027-01-01', today)).toBe('done')
    expect(deadlineState(false, '2027-03-09', today)).toBe('overdue')
    expect(deadlineState(false, today, today)).toBe('today')
    expect(deadlineState(false, '2027-03-13', today)).toBe('soon')
    expect(deadlineState(false, '2027-03-14', today)).toBe('later')
  })
})

describe('invoices', () => {
  it('adds tax, numbers per year and drops blank lines', () => {
    expect(invoiceTotals({ items: [{ desc: 'a', qty: 2, rate: 500 }], taxPct: 18 })).toEqual({ subtotal: 1000, tax: 180, total: 1180 })
    let d = base()
    const inv = { number: 'INV-2027-001', client: 'C', issued: today, due: today, items: [{ desc: 'a', qty: 1, rate: 1 }], taxPct: 0 }
    d = addInvoice(d, inv)
    expect(nextInvoiceNumber(d.invoices, 2027)).toBe('INV-2027-002')
    expect(nextInvoiceNumber(d.invoices, 2028)).toBe('INV-2028-001')
    expect(cleanItems([{ desc: ' ', qty: 1, rate: 5 }, { desc: 'ok', qty: 1, rate: 5 }])).toHaveLength(1)
    d = setInvoiceStatus(d, d.invoices[0].id, 'paid', today)
    expect(d.invoices[0].paidOn).toBe(today)
  })
})

describe('reviews', () => {
  it('summarises a week and writes sentences from the numbers', () => {
    let d = base()
    d = addTask(d, { title: 't1', date: '2027-03-09' })
    d = addTask(d, { title: 't2', date: '2027-03-10' })
    d = toggleTask(d, d.tasks[0].id)
    d = setDayNote(d, '2027-03-09', { mood: 4, note: 'good day' })
    const s = periodStats(d, 'week', today, today)
    expect(s.days).toHaveLength(7)
    expect(s.tasksDone).toBe(1)
    expect(s.tasksTotal).toBe(2)
    expect(s.moodAvg).toBe(4)
    expect(s.journalDays).toBe(1)
    const text = summaryLines(s, 'week', today, (n) => String(n)).join(' ')
    expect(text).toContain('1 of 2 tasks done (50%)')
  })
  it('finds the longest run of consecutive days', () => {
    expect(longestRun(['2027-03-01', '2027-03-02', '2027-03-03', '2027-03-07'])).toBe(3)
    expect(longestRun([])).toBe(0)
  })
  it('builds year stats', () => {
    let d = base()
    d = addTask(d, { title: 't', date: today })
    d = toggleTask(d, d.tasks[0].id)
    expect(yearStats(d, 2027).tasksDone).toBe(1)
    expect(yearStats(d, 2026).tasksDone).toBe(0)
  })
})

describe('xp and badges', () => {
  it('derives xp from data and levels follow the formula', () => {
    let d = base()
    d = addTask(d, { title: 't', date: today })
    d = toggleTask(d, d.tasks[0].id)
    expect(xpTotal(d)).toBe(10)
    expect(levelFor(0).level).toBe(1)
    expect(levelFor(50).level).toBe(2)
    expect(levelFor(200).level).toBe(3)
    expect(badges(d).find((b) => b.id === 'first-tick')?.earned).toBe(true)
    expect(badges(d).find((b) => b.id === 'ten')?.earned).toBe(false)
  })
})

describe('calendar export', () => {
  it('writes open tasks and deadlines, escapes text, skips done items', () => {
    let d = base()
    d = addTask(d, { title: 'Call, then email', date: '2027-03-31' })
    d = addTask(d, { title: 'finished', date: today })
    d = toggleTask(d, d.tasks[1].id)
    d = addDeadline(d, { title: 'Reel', due: today })
    const ics = buildIcs(d, '20270310T000000Z')
    expect(ics).toContain('SUMMARY:Call\\, then email')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270331')
    expect(ics).toContain('DTEND;VALUE=DATE:20270401')
    expect(ics).toContain('SUMMARY:Deadline: Reel')
    expect(ics).not.toContain('finished')
    expect(ics.split('BEGIN:VEVENT')).toHaveLength(3)
  })
})

describe('reminders', () => {
  const at = (h: number, m = 0) => new Date(2027, 2, 10, h, m)
  it('waits for the time, fires once, and stays quiet with nothing to say', () => {
    let d = setReminders(base(), { enabled: true, time: '09:00' })
    d = addTask(d, { title: 't', date: today })
    expect(dueReminder(d, at(8, 59))).toBeNull()
    expect(dueReminder(d, at(9, 0))?.body).toContain('1 task today')
    expect(dueReminder(setReminders(d, { lastFired: today }), at(10))).toBeNull()
    expect(dueReminder(setReminders(base(), { enabled: true }), at(10))).toBeNull()
    expect(dueReminder(setReminders(d, { enabled: false }), at(10))).toBeNull()
  })
})
