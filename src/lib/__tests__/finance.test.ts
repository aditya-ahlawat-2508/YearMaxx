import { describe, expect, it } from 'vitest'
import { guessMapping, monthSummary, netWorth, parseAmount, parseCsv, parseDate, rowsToImport, budgetRows } from '../finance'
import type { Txn } from '../types'

const tx = (p: Partial<Txn>): Txn => ({ id: Math.random().toString(), date: '2027-03-05', amount: 100, kind: 'expense', category: 'Food', accountId: 'a', ...p })

describe('month summary', () => {
  it('totals income, spending and savings rate', () => {
    const s = monthSummary([tx({ kind: 'income', amount: 1000 }), tx({ amount: 300 }), tx({ kind: 'saving', amount: 200 }), tx({ date: '2027-04-01', amount: 999 })], '2027-03')
    expect(s).toEqual({ income: 1000, expense: 300, saved: 200, savingsRate: 0.2 })
  })
})

describe('budgets', () => {
  it('compare spending with the limit', () => {
    const rows = budgetRows([{ category: 'Food', limit: 400 }], [tx({ amount: 300 })], '2027-03')
    expect(rows[0].ratio).toBeCloseTo(0.75)
  })
})

describe('net worth', () => {
  it('adds accounts, savings and investments, then subtracts debts', () => {
    const value = netWorth({
      accounts: [{ id: 'a', name: 'Bank', kind: 'bank', opening: 1000 }],
      txns: [tx({ kind: 'income', amount: 500 }), tx({ amount: 200 }), tx({ kind: 'saving', amount: 100 })],
      holdings: [{ id: 'h', name: 'SIP', kind: 'sip', invested: 800, current: 900 }],
      debts: [{ id: 'd', name: 'Loan', balance: 300, emi: 50 }],
    })
    // balance 1000 + 500 - 200 - 100 = 1200, savings 100, investments 900, debt 300
    expect(value).toBe(1900)
  })
})

describe('csv import', () => {
  const csv = 'Date,Narration,Debit,Credit\n05/03/2027,SWIGGY ORDER,250.00,\n06/03/2027,"Salary, March",,50000\nbad,row,1,\n'
  it('parses quoted fields', () => {
    expect(parseCsv(csv)[2][1]).toBe('Salary, March')
  })
  it('maps columns and reads debit and credit', () => {
    const rows = parseCsv(csv)
    const map = guessMapping(rows[0])
    expect(map).toMatchObject({ date: 0, description: 1, debit: 2, credit: 3 })
    const { ok, skipped } = rowsToImport(rows, map, {})
    expect(skipped).toBe(1)
    expect(ok[0]).toMatchObject({ date: '2027-03-05', amount: 250, kind: 'expense', category: 'Food' })
    expect(ok[1]).toMatchObject({ date: '2027-03-06', amount: 50000, kind: 'income' })
  })
  it('parses common date and amount shapes', () => {
    expect(parseDate('2027-3-5')).toBe('2027-03-05')
    expect(parseDate('5 Mar 2027')).toBe('2027-03-05')
    expect(parseAmount('₹1,250.50')).toBe(1250.5)
    expect(parseAmount('(300)')).toBe(-300)
  })
  it('uses remembered rules before built-in ones', () => {
    const rows = parseCsv('Date,Description,Amount\n2027-03-05,Chai Point,-80\n')
    const { ok } = rowsToImport(rows, guessMapping(rows[0]), { chai: 'Fun' })
    expect(ok[0].category).toBe('Fun')
  })
})

describe('categorize', () => {
  it('matches whole words only', async () => {
    const { categorize } = await import('../finance')
    expect(categorize('Business lunch', {})).toBe('Food')
    expect(categorize('Business trip hotel', {})).toBe('Other')
  })
})
