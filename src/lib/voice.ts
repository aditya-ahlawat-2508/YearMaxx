import { addDays, parseYmd } from './dates'
import { EXPENSE_CATEGORIES, categorize } from './finance'
import type { Priority, TxnKind } from './types'

export type Capture =
  | { type: 'task'; title: string; date: string; priority: Priority }
  | { type: 'txn'; kind: TxnKind; amount: number; category: string; note: string }
  | { type: 'unknown' }

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

// Words like "tomorrow" or "on friday" become a date, and are removed from the title.
const extractDate = (text: string, today: string): { date: string; rest: string } => {
  let rest = text
  let date = today
  const lower = text.toLowerCase()
  if (/\btomorrow\b/.test(lower)) {
    date = addDays(today, 1)
    rest = rest.replace(/\btomorrow\b/i, '')
  } else if (/\btoday\b/.test(lower)) {
    rest = rest.replace(/\btoday\b/i, '')
  } else {
    const day = WEEKDAYS.findIndex((w) => new RegExp(`\\b(on |next )?${w}\\b`).test(lower))
    if (day >= 0) {
      const current = parseYmd(today).getDay()
      const ahead = ((day - current + 7) % 7) || 7
      date = addDays(today, ahead)
      rest = rest.replace(new RegExp(`\\b(on |next )?${WEEKDAYS[day]}\\b`, 'i'), '')
    }
  }
  return { date, rest: rest.replace(/\s+/g, ' ').trim() }
}

const parseNumber = (text: string): number | null => {
  const m = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh|lac)?/i)
  if (!m) return null
  let value = parseFloat(m[1].replace(/,/g, ''))
  const unit = m[2]?.toLowerCase()
  if (unit === 'k' || unit === 'thousand') value *= 1000
  if (unit === 'lakh' || unit === 'lac') value *= 100000
  return value
}

// Turn one spoken or typed sentence into a task or a transaction. Rule based, so it works offline.
export const parseCapture = (input: string, today: string): Capture => {
  const text = input.trim().replace(/[.!?]+$/, '')
  if (!text) return { type: 'unknown' }
  const lower = text.toLowerCase()

  const spend = lower.match(/\b(spent|paid|bought|spend)\b/)
  const earn = lower.match(/\b(earned|received|got paid|income|salary)\b/)
  const save = lower.match(/\b(saved|save|put aside)\b/)
  const amount = parseNumber(text)

  if (amount && (spend || earn || save)) {
    const kind: TxnKind = earn ? 'income' : save ? 'saving' : 'expense'
    const noteMatch = text.match(/\b(?:on|for|from)\s+(.+)$/i)
    const note = (noteMatch?.[1] ?? '').trim()
    const category = kind === 'expense' ? categorize(note || text, {}) : kind === 'income' ? 'Other' : 'Savings'
    return { type: 'txn', kind, amount, category: EXPENSE_CATEGORIES.includes(category) || kind !== 'expense' ? category : 'Other', note }
  }

  const priority: Priority = /\b(urgent|important|asap|high priority)\b/.test(lower) ? 1 : 2
  const cleaned = text
    .replace(/^(please\s+)?(add (a )?task( to)?|remind me to|i need to|i have to|todo|to do|task)\s*/i, '')
    .replace(/\b(urgent|important|asap|high priority)\b/gi, '')
  const { date, rest } = extractDate(cleaned, today)
  const title = rest.replace(/^to\s+/i, '').trim()
  if (!title) return { type: 'unknown' }
  return { type: 'task', title: title.charAt(0).toUpperCase() + title.slice(1), date, priority }
}
