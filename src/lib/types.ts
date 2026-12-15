export type Priority = 1 | 2 | 3 // 1 = top priority

export type Task = {
  id: string
  title: string
  date: string // YYYY-MM-DD
  priority: Priority
  done: boolean
  goalId?: string // monthly goal this task feeds
}

export type Habit = {
  id: string
  name: string
  perWeek: number // target days per week, 1 to 7
  goalId?: string // monthly goal this habit feeds
  archived?: boolean
}

// habit id -> dates it was done
export type HabitLogs = Record<string, string[]>

export type GoalType = 'checklist' | 'numeric' | 'habit' | 'finance'
export type FinanceGoalKind = 'saved' | 'income'

export type MonthlyGoal = {
  id: string
  month: string // YYYY-MM
  title: string
  type: GoalType
  target: number
  current: number // used by numeric goals and by checklist goals with no linked tasks
  weight: number
  yearlyId?: string
  habitId?: string // for habit goals
  financeKind?: FinanceGoalKind // for finance goals
  archived?: boolean
}

export type YearlyGoal = {
  id: string
  year: number
  title: string
  mode: 'sum' | 'milestone'
  target: number // used in sum mode
  weight: number
  archived?: boolean
}

export type DayNote = { mood?: 1 | 2 | 3 | 4 | 5; note?: string }

export type AccountKind = 'cash' | 'bank' | 'card' | 'wallet' | 'investment'
export type Account = { id: string; name: string; kind: AccountKind; opening: number }

export type TxnKind = 'income' | 'expense' | 'saving'
export type Txn = {
  id: string
  date: string
  amount: number // always positive
  kind: TxnKind
  category: string
  accountId: string
  note?: string
  source?: string // income source such as Salary
}

export type Budget = { category: string; limit: number }

export type HoldingKind = 'sip' | 'stock' | 'fd' | 'gold' | 'crypto' | 'other'
export type Holding = { id: string; name: string; kind: HoldingKind; invested: number; current: number }

export type Debt = { id: string; name: string; balance: number; emi: number; due?: string }

export type NetWorthPoint = { month: string; value: number }

/* ---------- Business HQ ---------- */

export type DealStage = 'lead' | 'talking' | 'negotiating' | 'won' | 'lost'
export type Deal = {
  id: string
  brand: string
  title: string
  stage: DealStage
  value: number
  source: string // Brand deal, Client, Affiliate, Product, Other
  created: string // YYYY-MM-DD
  closedOn?: string // set when the deal is won or lost
}

export type Deadline = { id: string; title: string; due: string; done: boolean; dealId?: string }

// One number tracked per month, such as followers or posts published.
export type Kpi = { id: string; name: string; target: number; values: Record<string, number> }

export type InvoiceStatus = 'draft' | 'sent' | 'paid'
export type InvoiceItem = { desc: string; qty: number; rate: number }
export type Invoice = {
  id: string
  number: string
  client: string
  issued: string
  due: string
  items: InvoiceItem[]
  taxPct: number
  status: InvoiceStatus
  paidOn?: string
}

// Reflection answers for a week (key 'w:YYYY-MM-DD' of its Monday) or a month (key 'm:YYYY-MM').
export type Review = { wins?: string; lessons?: string; next?: string }

export type Reminders = {
  enabled: boolean
  time: string // HH:MM, local time
  habits: boolean
  deadlines: boolean
  lastFired?: string // YYYY-MM-DD, so a reminder fires once a day
}

export type Plan = 'free' | 'lifetime'

export type Settings = {
  themeId: string
  font: 'editorial' | 'rounded' | 'clean'
  density: 'comfortable' | 'compact'
  currency: string // ISO code
  year: number
  plan: Plan
  onboarded: boolean
  setup: 'student' | 'creator' | 'freelancer' | 'blank'
  voiceUsed: Record<string, number> // month -> voice captures used
  csvRules: Record<string, string> // keyword -> category, remembered between imports
  reminders: Reminders
  businessName: string // shown on invoices
}

export type AppData = {
  tasks: Task[]
  habits: Habit[]
  habitLogs: HabitLogs
  monthlyGoals: MonthlyGoal[]
  yearlyGoals: YearlyGoal[]
  dayNotes: Record<string, DayNote>
  accounts: Account[]
  txns: Txn[]
  budgets: Budget[]
  holdings: Holding[]
  debts: Debt[]
  netWorth: NetWorthPoint[]
  deals: Deal[]
  deadlines: Deadline[]
  kpis: Kpi[]
  invoices: Invoice[]
  reviews: Record<string, Review>
  settings: Settings
}
