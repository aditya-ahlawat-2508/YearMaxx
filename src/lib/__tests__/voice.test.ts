import { describe, expect, it } from 'vitest'
import { parseCapture } from '../voice'

// 2027-03-10 is a Wednesday.
const today = '2027-03-10'

describe('parseCapture', () => {
  it('reads an expense with amount and note', () => {
    expect(parseCapture('Spent 450 on lunch', today)).toMatchObject({ type: 'txn', kind: 'expense', amount: 450, category: 'Food', note: 'lunch' })
  })
  it('reads income and shorthand amounts', () => {
    expect(parseCapture('earned 5k from freelance work', today)).toMatchObject({ type: 'txn', kind: 'income', amount: 5000 })
    expect(parseCapture('received 1.5 lakh salary', today)).toMatchObject({ kind: 'income', amount: 150000 })
  })
  it('reads savings', () => {
    expect(parseCapture('saved 2000 this week', today)).toMatchObject({ type: 'txn', kind: 'saving', amount: 2000 })
  })
  it('reads a task with a date', () => {
    expect(parseCapture('remind me to call mom tomorrow', today)).toMatchObject({ type: 'task', title: 'Call mom', date: '2027-03-11', priority: 2 })
    expect(parseCapture('add task send invoice on friday', today)).toMatchObject({ type: 'task', title: 'Send invoice', date: '2027-03-12' })
  })
  it('marks urgent tasks as top priority', () => {
    expect(parseCapture('urgent fix the landing page', today)).toMatchObject({ type: 'task', priority: 1, title: 'Fix the landing page' })
  })
  it('gives up on empty input', () => {
    expect(parseCapture('   ', today)).toEqual({ type: 'unknown' })
  })
})
