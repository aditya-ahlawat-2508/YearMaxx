// Pure functions: each takes the app data and returns new data. Easy to test, easy to move to a server later.
import type { AppData, Account, Debt, Deal, DealStage, Deadline, GoalType, Holding, Invoice, InvoiceItem, MonthlyGoal, Priority, Review, Settings, Task, Txn, YearlyGoal } from './types'
import { monthKey } from './dates'
import { LIMITS } from './plan'
import { uid } from './format'
import { recordNetWorth, netWorth, type ImportRow, isDuplicate } from './finance'
import { toggleDate } from './habits'
import type { Capture } from './voice'

/* ---------- plan limits ---------- */

export const monthlyGoalCount = (d: AppData, month: string) => d.monthlyGoals.filter((g) => g.month === month && !g.archived).length
export const yearlyGoalCount = (d: AppData, year: number) => d.yearlyGoals.filter((g) => g.year === year && !g.archived).length

export const canAddMonthlyGoal = (d: AppData, month: string) => monthlyGoalCount(d, month) < LIMITS[d.settings.plan].goals
export const canAddYearlyGoal = (d: AppData, year: number) => yearlyGoalCount(d, year) < LIMITS[d.settings.plan].goals
export const canAddTxn = (d: AppData, count = 1) => d.txns.length + count <= LIMITS[d.settings.plan].transactions
export const voiceLeft = (d: AppData, month: string) => Math.max(0, LIMITS[d.settings.plan].voicePerMonth - (d.settings.voiceUsed[month] ?? 0))

/* ---------- tasks ---------- */

export const addTask = (d: AppData, t: { title: string; date: string; priority?: Priority; goalId?: string }): AppData => ({
  ...d,
  tasks: [...d.tasks, { id: uid(), title: t.title.trim(), date: t.date, priority: t.priority ?? 2, done: false, goalId: t.goalId }],
})

export const updateTask = (d: AppData, id: string, patch: Partial<Task>): AppData => ({
  ...d,
  tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
})

export const toggleTask = (d: AppData, id: string): AppData => ({
  ...d,
  tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
})

export const deleteTask = (d: AppData, id: string): AppData => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })

// One tap: move every unfinished task from a past day to another day.
export const rollOverTasks = (d: AppData, from: string, to: string): AppData => ({
  ...d,
  tasks: d.tasks.map((t) => (t.date === from && !t.done ? { ...t, date: to } : t)),
})

/* ---------- habits ---------- */

export const addHabit = (d: AppData, name: string, perWeek: number): AppData => ({
  ...d,
  habits: [...d.habits, { id: uid(), name: name.trim(), perWeek }],
})

export const toggleHabit = (d: AppData, habitId: string, date: string): AppData => ({
  ...d,
  habitLogs: { ...d.habitLogs, [habitId]: toggleDate(d.habitLogs[habitId] ?? [], date) },
})

export const deleteHabit = (d: AppData, id: string): AppData => {
  const { [id]: _removed, ...logs } = d.habitLogs
  return { ...d, habits: d.habits.filter((h) => h.id !== id), habitLogs: logs }
}

/* ---------- goals ---------- */

export const addMonthlyGoal = (
  d: AppData,
  g: { month: string; title: string; type: GoalType; target: number; yearlyId?: string; habitId?: string; financeKind?: 'saved' | 'income' },
): AppData => {
  const goal: MonthlyGoal = { id: uid(), current: 0, weight: 1, ...g, title: g.title.trim(), target: g.type === 'checklist' ? 1 : g.target }
  return { ...d, monthlyGoals: [...d.monthlyGoals, goal] }
}

export const updateMonthlyGoal = (d: AppData, id: string, patch: Partial<MonthlyGoal>): AppData => ({
  ...d,
  monthlyGoals: d.monthlyGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
})

export const deleteMonthlyGoal = (d: AppData, id: string): AppData => ({
  ...d,
  monthlyGoals: d.monthlyGoals.filter((g) => g.id !== id),
  tasks: d.tasks.map((t) => (t.goalId === id ? { ...t, goalId: undefined } : t)),
})

export const addYearlyGoal = (d: AppData, g: { year: number; title: string; mode: 'sum' | 'milestone'; target: number }): AppData => {
  const goal: YearlyGoal = { id: uid(), weight: 1, ...g, title: g.title.trim() }
  return { ...d, yearlyGoals: [...d.yearlyGoals, goal] }
}

export const updateYearlyGoal = (d: AppData, id: string, patch: Partial<YearlyGoal>): AppData => ({
  ...d,
  yearlyGoals: d.yearlyGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
})

// Deleting a yearly goal keeps its monthly goals; they just lose their parent.
export const deleteYearlyGoal = (d: AppData, id: string): AppData => ({
  ...d,
  yearlyGoals: d.yearlyGoals.filter((g) => g.id !== id),
  monthlyGoals: d.monthlyGoals.map((g) => (g.yearlyId === id ? { ...g, yearlyId: undefined } : g)),
})

/* ---------- day notes ---------- */

export const setDayNote = (d: AppData, date: string, patch: { mood?: 1 | 2 | 3 | 4 | 5; note?: string }): AppData => ({
  ...d,
  dayNotes: { ...d.dayNotes, [date]: { ...d.dayNotes[date], ...patch } },
})

/* ---------- finance ---------- */

const withNetWorth = (d: AppData, month: string): AppData => ({ ...d, netWorth: recordNetWorth(d.netWorth, month, netWorth(d)) })

export const addTxn = (d: AppData, t: Omit<Txn, 'id'>): AppData => withNetWorth({ ...d, txns: [...d.txns, { id: uid(), ...t }] }, monthKey(t.date))

export const deleteTxn = (d: AppData, id: string): AppData => ({ ...d, txns: d.txns.filter((t) => t.id !== id) })

export const addAccount = (d: AppData, a: Omit<Account, 'id'>): AppData => ({ ...d, accounts: [...d.accounts, { id: uid(), ...a }] })

export const setBudget = (d: AppData, category: string, limit: number): AppData => ({
  ...d,
  budgets: d.budgets.some((b) => b.category === category)
    ? d.budgets.map((b) => (b.category === category ? { ...b, limit } : b))
    : [...d.budgets, { category, limit }],
})

export const removeBudget = (d: AppData, category: string): AppData => ({ ...d, budgets: d.budgets.filter((b) => b.category !== category) })

export const addHolding = (d: AppData, h: Omit<Holding, 'id'>): AppData => ({ ...d, holdings: [...d.holdings, { id: uid(), ...h }] })
export const updateHolding = (d: AppData, id: string, patch: Partial<Holding>): AppData => ({
  ...d,
  holdings: d.holdings.map((h) => (h.id === id ? { ...h, ...patch } : h)),
})
export const deleteHolding = (d: AppData, id: string): AppData => ({ ...d, holdings: d.holdings.filter((h) => h.id !== id) })

export const addDebt = (d: AppData, x: Omit<Debt, 'id'>): AppData => ({ ...d, debts: [...d.debts, { id: uid(), ...x }] })
export const deleteDebt = (d: AppData, id: string): AppData => ({ ...d, debts: d.debts.filter((x) => x.id !== id) })

// Import bank rows into one account. Skips repeats and stops at the plan's transaction limit.
export const importRows = (
  d: AppData,
  rows: ImportRow[],
  accountId: string,
  rememberedRules: Record<string, string>,
): { data: AppData; added: number; duplicates: number; blocked: number } => {
  const fresh = rows.filter((r) => !isDuplicate(d.txns, r))
  const room = Math.max(0, LIMITS[d.settings.plan].transactions - d.txns.length)
  const accepted = fresh.slice(0, room)
  const txns: Txn[] = accepted.map((r) => ({
    id: uid(),
    date: r.date,
    amount: r.amount,
    kind: r.kind,
    category: r.category,
    accountId,
    note: r.description,
  }))
  const next = { ...d, txns: [...d.txns, ...txns], settings: { ...d.settings, csvRules: { ...d.settings.csvRules, ...rememberedRules } } }
  return { data: next, added: txns.length, duplicates: rows.length - fresh.length, blocked: fresh.length - accepted.length }
}

/* ---------- quick capture and voice ---------- */

export const applyCapture = (d: AppData, c: Capture, today: string, countAsVoice: boolean): { data: AppData; message: string } => {
  const month = monthKey(today)
  if (countAsVoice && voiceLeft(d, month) === 0) return { data: d, message: 'Voice limit reached for this month. Typing still works.' }
  const used = countAsVoice ? { ...d.settings.voiceUsed, [month]: (d.settings.voiceUsed[month] ?? 0) + 1 } : d.settings.voiceUsed
  let next: AppData = { ...d, settings: { ...d.settings, voiceUsed: used } }

  if (c.type === 'task') {
    next = addTask(next, { title: c.title, date: c.date, priority: c.priority })
    return { data: next, message: `Task added: ${c.title}` }
  }
  if (c.type === 'txn') {
    if (!canAddTxn(next)) return { data: d, message: 'Transaction limit reached on the free plan.' }
    const accountId = next.accounts[0]?.id ?? 'acc-cash'
    next = addTxn(next, { date: today, amount: c.amount, kind: c.kind, category: c.category, accountId, note: c.note })
    return { data: next, message: `${c.kind === 'income' ? 'Income' : c.kind === 'saving' ? 'Saving' : 'Expense'} added: ${c.amount}` }
  }
  return { data: d, message: 'Could not understand that. Try: spent 300 on lunch, or remind me to call mom tomorrow.' }
}

/* ---------- settings ---------- */

export const setSettings = (d: AppData, patch: Partial<Settings>): AppData => ({ ...d, settings: { ...d.settings, ...patch } })

/* ---------- Business HQ ---------- */

export const addDeal = (d: AppData, deal: { brand: string; title: string; value: number; source: string }, today: string): AppData => ({
  ...d,
  deals: [...d.deals, { id: uid(), brand: deal.brand.trim(), title: deal.title.trim(), stage: 'lead', value: deal.value, source: deal.source, created: today }],
})

// Moving a deal to won or lost stamps the close date; moving it back clears it.
export const moveDeal = (d: AppData, id: string, stage: DealStage, today: string): AppData => ({
  ...d,
  deals: d.deals.map((x): Deal => {
    if (x.id !== id) return x
    const closed = stage === 'won' || stage === 'lost'
    return { ...x, stage, closedOn: closed ? today : undefined }
  }),
})

export const deleteDeal = (d: AppData, id: string): AppData => ({
  ...d,
  deals: d.deals.filter((x) => x.id !== id),
  deadlines: d.deadlines.map((x) => (x.dealId === id ? { ...x, dealId: undefined } : x)),
})

export const addDeadline = (d: AppData, dl: { title: string; due: string; dealId?: string }): AppData => ({
  ...d,
  deadlines: [...d.deadlines, { id: uid(), title: dl.title.trim(), due: dl.due, done: false, dealId: dl.dealId }],
})

export const toggleDeadline = (d: AppData, id: string): AppData => ({
  ...d,
  deadlines: d.deadlines.map((x): Deadline => (x.id === id ? { ...x, done: !x.done } : x)),
})

export const deleteDeadline = (d: AppData, id: string): AppData => ({ ...d, deadlines: d.deadlines.filter((x) => x.id !== id) })

export const addKpi = (d: AppData, name: string, target: number): AppData => ({
  ...d,
  kpis: [...d.kpis, { id: uid(), name: name.trim(), target, values: {} }],
})

export const setKpiValue = (d: AppData, id: string, month: string, value: number): AppData => ({
  ...d,
  kpis: d.kpis.map((k) => (k.id === id ? { ...k, values: { ...k.values, [month]: value } } : k)),
})

export const deleteKpi = (d: AppData, id: string): AppData => ({ ...d, kpis: d.kpis.filter((k) => k.id !== id) })

/* ---------- invoices ---------- */

export const addInvoice = (d: AppData, inv: { number: string; client: string; issued: string; due: string; items: InvoiceItem[]; taxPct: number }): AppData => ({
  ...d,
  invoices: [...d.invoices, { id: uid(), ...inv, status: 'draft' }],
})

export const setInvoiceStatus = (d: AppData, id: string, status: Invoice['status'], today: string): AppData => ({
  ...d,
  invoices: d.invoices.map((i) => (i.id === id ? { ...i, status, paidOn: status === 'paid' ? today : undefined } : i)),
})

export const deleteInvoice = (d: AppData, id: string): AppData => ({ ...d, invoices: d.invoices.filter((i) => i.id !== id) })

/* ---------- journal, reviews, reminders ---------- */

export const setReview = (d: AppData, key: string, patch: Review): AppData => ({
  ...d,
  reviews: { ...d.reviews, [key]: { ...d.reviews[key], ...patch } },
})

export const setReminders = (d: AppData, patch: Partial<AppData['settings']['reminders']>): AppData => ({
  ...d,
  settings: { ...d.settings, reminders: { ...d.settings.reminders, ...patch } },
})
