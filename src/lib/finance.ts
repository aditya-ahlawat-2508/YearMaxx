import type { Account, AppData, Budget, Debt, Holding, NetWorthPoint, Txn } from './types'
import { monthKey } from './dates'

export const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Rent', 'Bills', 'Shopping', 'Health', 'Fun', 'Study', 'Business', 'Other']
export const INCOME_SOURCES = ['Salary', 'Freelance', 'Business', 'Dividends', 'Interest', 'Other']

const sum = (items: Txn[]) => items.reduce((s, t) => s + t.amount, 0)

export const monthTxns = (txns: Txn[], month: string) => txns.filter((t) => monthKey(t.date) === month)

export type MonthSummary = { income: number; expense: number; saved: number; savingsRate: number | null }

export const monthSummary = (txns: Txn[], month: string): MonthSummary => {
  const list = monthTxns(txns, month)
  const income = sum(list.filter((t) => t.kind === 'income'))
  const expense = sum(list.filter((t) => t.kind === 'expense'))
  const saved = sum(list.filter((t) => t.kind === 'saving'))
  return { income, expense, saved, savingsRate: income > 0 ? saved / income : null }
}

export const spendByCategory = (txns: Txn[], month: string): { category: string; amount: number }[] => {
  const totals = new Map<string, number>()
  for (const t of monthTxns(txns, month).filter((x) => x.kind === 'expense')) {
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount)
  }
  return [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

export const incomeBySource = (txns: Txn[], month: string): { source: string; amount: number }[] => {
  const totals = new Map<string, number>()
  for (const t of monthTxns(txns, month).filter((x) => x.kind === 'income')) {
    const key = t.source ?? t.category
    totals.set(key, (totals.get(key) ?? 0) + t.amount)
  }
  return [...totals].map(([source, amount]) => ({ source, amount })).sort((a, b) => b.amount - a.amount)
}

export type BudgetRow = { category: string; limit: number; spent: number; ratio: number }

export const budgetRows = (budgets: Budget[], txns: Txn[], month: string): BudgetRow[] => {
  const spent = new Map(spendByCategory(txns, month).map((r) => [r.category, r.amount]))
  return budgets.map((b) => {
    const s = spent.get(b.category) ?? 0
    return { category: b.category, limit: b.limit, spent: s, ratio: b.limit > 0 ? s / b.limit : 0 }
  })
}

// Starter templates: shares of monthly income per category.
export const budgetTemplate = (kind: '50-30-20' | 'zero-based', income: number): Budget[] => {
  if (kind === '50-30-20') {
    return [
      { category: 'Rent', limit: Math.round(income * 0.25) },
      { category: 'Bills', limit: Math.round(income * 0.1) },
      { category: 'Food', limit: Math.round(income * 0.15) },
      { category: 'Fun', limit: Math.round(income * 0.15) },
      { category: 'Shopping', limit: Math.round(income * 0.15) },
    ]
  }
  // Zero-based: every rupee is given a job, with the rest left for saving.
  return EXPENSE_CATEGORIES.slice(0, 6).map((category) => ({ category, limit: Math.round(income / 8) }))
}

// Balance = opening balance + income - expenses - money moved to savings.
export const accountBalance = (account: Account, txns: Txn[]): number => {
  const mine = txns.filter((t) => t.accountId === account.id)
  return account.opening + sum(mine.filter((t) => t.kind === 'income')) - sum(mine.filter((t) => t.kind !== 'income'))
}

export const holdingsTotals = (holdings: Holding[]) => {
  const invested = holdings.reduce((s, h) => s + h.invested, 0)
  const current = holdings.reduce((s, h) => s + h.current, 0)
  return { invested, current, gain: current - invested }
}

export const allocation = (holdings: Holding[]): { kind: string; value: number }[] => {
  const totals = new Map<string, number>()
  for (const h of holdings) totals.set(h.kind, (totals.get(h.kind) ?? 0) + h.current)
  return [...totals].map(([kind, value]) => ({ kind, value })).sort((a, b) => b.value - a.value)
}

// Net worth = account balances + savings put aside + investments - debts.
export const netWorth = (data: Pick<AppData, 'accounts' | 'txns' | 'holdings' | 'debts'>): number => {
  const balances = data.accounts.reduce((s, a) => s + accountBalance(a, data.txns), 0)
  const savings = sum(data.txns.filter((t) => t.kind === 'saving'))
  const invested = holdingsTotals(data.holdings).current
  const owed = data.debts.reduce((s: number, d: Debt) => s + d.balance, 0)
  return balances + savings + invested - owed
}

// Keep one saved point per month so the net worth line has history.
export const recordNetWorth = (points: NetWorthPoint[], month: string, value: number): NetWorthPoint[] => {
  const rest = points.filter((p) => p.month !== month)
  return [...rest, { month, value }].sort((a, b) => a.month.localeCompare(b.month))
}

/* ---------- CSV import ---------- */

// Parse CSV text with quoted fields into rows of strings.
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
    } else field += ch
  }
  row.push(field)
  if (row.some((c) => c.trim() !== '')) rows.push(row)
  return rows
}

export type CsvMapping = { date: number; description: number; amount: number; debit: number; credit: number }

// Guess which column is which from the header names. -1 means not found.
export const guessMapping = (header: string[]): CsvMapping => {
  const find = (...names: string[]) => header.findIndex((h) => names.some((n) => h.toLowerCase().includes(n)))
  return {
    date: find('date'),
    description: find('description', 'narration', 'particular', 'details', 'memo', 'payee'),
    amount: find('amount'),
    debit: find('debit', 'withdraw'),
    credit: find('credit', 'deposit'),
  }
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

// Accepts 2026-03-05, 05/03/2026 (day first), 05-03-26 and 5 Mar 2026.
export const parseDate = (raw: string): string | null => {
  const s = raw.trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/)
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3]
    return `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  }
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{2,4})$/)
  if (m) {
    const idx = MONTHS.indexOf(m[2].toLowerCase())
    if (idx < 0) return null
    const year = m[3].length === 2 ? `20${m[3]}` : m[3]
    return `${year}-${String(idx + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`
  }
  return null
}

export const parseAmount = (raw: string): number => {
  const cleaned = raw.replace(/[^0-9.\-()]/g, '')
  if (cleaned === '') return 0
  const negative = cleaned.startsWith('(') || cleaned.startsWith('-')
  const value = parseFloat(cleaned.replace(/[()-]/g, ''))
  return Number.isNaN(value) ? 0 : negative ? -value : value
}

const DEFAULT_RULES: Record<string, string> = {
  swiggy: 'Food', zomato: 'Food', restaurant: 'Food', cafe: 'Food', grocery: 'Food', bigbasket: 'Food',
  breakfast: 'Food', lunch: 'Food', dinner: 'Food', snack: 'Food', coffee: 'Food', chai: 'Food', food: 'Food',
  uber: 'Transport', ola: 'Transport', metro: 'Transport', fuel: 'Transport', petrol: 'Transport',
  cab: 'Transport', taxi: 'Transport', bus: 'Transport', auto: 'Transport', train: 'Transport',
  rent: 'Rent', electricity: 'Bills', recharge: 'Bills', broadband: 'Bills', bill: 'Bills',
  netflix: 'Fun', spotify: 'Fun', movie: 'Fun', game: 'Fun',
  amazon: 'Shopping', flipkart: 'Shopping', myntra: 'Shopping', clothes: 'Shopping',
  pharmacy: 'Health', hospital: 'Health', doctor: 'Health', medicine: 'Health',
  book: 'Study', course: 'Study', tuition: 'Study', stationery: 'Study',
}

// Look the description up in the user's remembered rules first, then the built-in ones.
export const categorize = (description: string, rules: Record<string, string>): string => {
  const text = description.toLowerCase()
  for (const [word, category] of Object.entries({ ...DEFAULT_RULES, ...rules })) {
    // Whole-word match, so "bus" does not catch "business".
    if (new RegExp(`\\b${word}s?\\b`).test(text)) return category
  }
  return 'Other'
}

export type ImportRow = { date: string; description: string; amount: number; kind: 'income' | 'expense'; category: string }

// Turn parsed CSV rows into transactions. Skips the header and any row that cannot be read.
export const rowsToImport = (rows: string[][], map: CsvMapping, rules: Record<string, string>): { ok: ImportRow[]; skipped: number } => {
  const ok: ImportRow[] = []
  let skipped = 0
  for (const row of rows.slice(1)) {
    const date = map.date >= 0 ? parseDate(row[map.date] ?? '') : null
    const description = map.description >= 0 ? (row[map.description] ?? '').trim() : ''
    let signed = 0
    if (map.amount >= 0) signed = parseAmount(row[map.amount] ?? '')
    else {
      const debit = map.debit >= 0 ? parseAmount(row[map.debit] ?? '') : 0
      const credit = map.credit >= 0 ? parseAmount(row[map.credit] ?? '') : 0
      signed = Math.abs(credit) - Math.abs(debit)
    }
    if (!date || signed === 0) {
      skipped++
      continue
    }
    const kind = signed > 0 ? 'income' : 'expense'
    ok.push({ date, description, amount: Math.abs(signed), kind, category: kind === 'income' ? 'Other' : categorize(description, rules) })
  }
  return { ok, skipped }
}

// Same bank row imported twice should not double count.
export const isDuplicate = (existing: Txn[], row: ImportRow): boolean =>
  existing.some((t) => t.date === row.date && t.amount === row.amount && (t.note ?? '') === row.description && t.kind === row.kind)
