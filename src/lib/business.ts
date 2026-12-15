import type { AppData, Deal, DealStage } from './types'

export const STAGES: { id: DealStage; label: string }[] = [
  { id: 'lead', label: 'Lead' },
  { id: 'talking', label: 'Talking' },
  { id: 'negotiating', label: 'Negotiating' },
  { id: 'won', label: 'Won' },
  { id: 'lost', label: 'Lost' },
]

export const DEAL_SOURCES = ['Brand deal', 'Client work', 'Affiliate', 'Product sales', 'Other']

const sum = (deals: Deal[]) => deals.reduce((s, d) => s + d.value, 0)

export const openDeals = (deals: Deal[]) => deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost')

export const pipelineValue = (deals: Deal[]) => sum(openDeals(deals))

// A period is a month key (YYYY-MM) or a year ('YYYY'); a deal counts when it was won inside it.
export const wonIn = (deals: Deal[], period: string): Deal[] =>
  deals.filter((d) => d.stage === 'won' && (d.closedOn ?? '').startsWith(period))

export const wonValue = (deals: Deal[], period: string) => sum(wonIn(deals, period))

export const revenueBySource = (deals: Deal[], period: string): { source: string; value: number }[] => {
  const totals = new Map<string, number>()
  for (const d of wonIn(deals, period)) totals.set(d.source, (totals.get(d.source) ?? 0) + d.value)
  return [...totals].map(([source, value]) => ({ source, value })).sort((a, b) => b.value - a.value)
}

// Share of closed deals that were won, or null when nothing has closed yet.
export const winRate = (deals: Deal[]): number | null => {
  const won = deals.filter((d) => d.stage === 'won').length
  const lost = deals.filter((d) => d.stage === 'lost').length
  return won + lost === 0 ? null : won / (won + lost)
}

export type DeadlineState = 'done' | 'overdue' | 'today' | 'soon' | 'later'

export const deadlineState = (done: boolean, due: string, today: string): DeadlineState => {
  if (done) return 'done'
  if (due < today) return 'overdue'
  if (due === today) return 'today'
  const soon = new Date(`${today}T00:00:00`)
  soon.setDate(soon.getDate() + 3)
  const limit = `${soon.getFullYear()}-${String(soon.getMonth() + 1).padStart(2, '0')}-${String(soon.getDate()).padStart(2, '0')}`
  return due <= limit ? 'soon' : 'later'
}

export const sortedDeadlines = (data: AppData) =>
  [...data.deadlines].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due))
