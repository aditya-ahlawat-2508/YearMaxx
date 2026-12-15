import type { AppData, Deadline, Deal, Habit, HabitLogs, Kpi, MonthlyGoal, Task, Txn, YearlyGoal } from './types'
import { addDays, monthKey, todayYmd } from './dates'
import { emptyData } from './defaults'
import { budgetTemplate } from './finance'

type Setup = 'student' | 'creator' | 'freelancer'

// Small repeatable random numbers so sample data looks the same every time.
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

type Config = {
  habits: [string, number][]
  tasks: [string, 1 | 2 | 3][]
  yearly: [string, 'sum' | 'milestone', number][]
  numericGoal: [string, number]
  saveTarget: number
  income: [string, string, number][] // source, label, amount
  spending: [string, string, number][] // category, label, typical amount
  holdings: [string, 'sip' | 'stock' | 'fd' | 'gold' | 'crypto' | 'other', number, number][]
}

const CONFIGS: Record<Setup, Config> = {
  student: {
    habits: [['Study 2 hours', 6], ['Workout', 4], ['Read 20 pages', 5]],
    tasks: [['Finish assignment draft', 1], ['Revise chapter notes', 2], ['Reply to group project chat', 3], ['Plan weekend study block', 2]],
    yearly: [['Finish the year with top grades', 'milestone', 1], ['Save for a laptop', 'sum', 20000]],
    numericGoal: ['Finish 3 chapters', 3],
    saveTarget: 2000,
    income: [['Other', 'Monthly allowance', 8000], ['Freelance', 'Tutoring', 2500]],
    spending: [['Food', 'Canteen lunch', 120], ['Transport', 'Metro top-up', 200], ['Study', 'Stationery', 350], ['Fun', 'Movie night', 450]],
    holdings: [['Small SIP', 'sip', 3000, 3180]],
  },
  creator: {
    habits: [['Post a reel', 5], ['Film or edit for 1 hour', 6], ['Reply to comments', 7]],
    tasks: [['Script next reel', 1], ['Edit the brand video', 1], ['Send deliverables to a brand', 2], ['Batch-shoot three hooks', 2]],
    yearly: [['Grow the channel to 50k followers', 'milestone', 1], ['Earn 6 lakh from content', 'sum', 600000]],
    numericGoal: ['Publish 12 reels', 12],
    saveTarget: 10000,
    income: [['Freelance', 'Brand deal', 35000], ['Business', 'Affiliate payout', 6000]],
    spending: [['Business', 'Editing software', 900], ['Food', 'Cafe work session', 380], ['Shopping', 'Props', 1200], ['Bills', 'Phone bill', 799]],
    holdings: [['Index SIP', 'sip', 24000, 26100], ['Gold coin', 'gold', 15000, 16400]],
  },
  freelancer: {
    habits: [['Deep work block', 5], ['Send one outreach message', 5], ['Walk 30 minutes', 6]],
    tasks: [['Send invoice to client', 1], ['Draft proposal for new lead', 1], ['Follow up on two leads', 2], ['Review next week schedule', 3]],
    yearly: [['Reach a steady client roster', 'milestone', 1], ['Earn 12 lakh this year', 'sum', 1200000]],
    numericGoal: ['Close 4 new clients', 4],
    saveTarget: 15000,
    income: [['Freelance', 'Client project', 60000], ['Freelance', 'Retainer', 25000]],
    spending: [['Business', 'Tools subscription', 1500], ['Food', 'Lunch', 260], ['Transport', 'Cab to client', 420], ['Rent', 'Co-working desk', 4500]],
    holdings: [['Index SIP', 'sip', 40000, 43200], ['Fixed deposit', 'fd', 50000, 52100]],
  },
}

export const buildSample = (setup: Setup, today = todayYmd(), year = Number(today.slice(0, 4))): AppData => {
  const cfg = CONFIGS[setup]
  const rand = seeded(setup.length * 97)
  const data = emptyData(year)
  const month = monthKey(today)
  let n = 0
  const id = (p: string) => `${p}-${setup}-${n++}`

  const habits: Habit[] = cfg.habits.map(([name, perWeek]) => ({ id: id('hab'), name, perWeek }))
  const habitLogs: HabitLogs = {}
  for (const h of habits) {
    habitLogs[h.id] = []
    for (let back = 0; back < 40; back++) {
      if (rand() < h.perWeek / 7 + 0.05) habitLogs[h.id].push(addDays(today, -back))
    }
    habitLogs[h.id].sort()
  }

  const yearly: YearlyGoal[] = cfg.yearly.map(([title, mode, target]) => ({ id: id('yg'), year, title, mode, target, weight: 1 }))
  const [milestone, money] = yearly

  const goals: MonthlyGoal[] = [
    { id: id('mg'), month, title: cfg.numericGoal[0], type: 'numeric', target: cfg.numericGoal[1], current: Math.ceil(cfg.numericGoal[1] / 3), weight: 1, yearlyId: milestone.id },
    { id: id('mg'), month, title: `${habits[0].name}, 20 days`, type: 'habit', target: 20, current: 0, weight: 1, habitId: habits[0].id, yearlyId: milestone.id },
    { id: id('mg'), month, title: 'Put money aside', type: 'finance', financeKind: 'saved', target: cfg.saveTarget, current: 0, weight: 1, yearlyId: money.id },
    { id: id('mg'), month, title: 'Tidy up the week plan', type: 'checklist', target: 1, current: 0, weight: 1 },
  ]
  const checklistId = goals[3].id

  const tasks: Task[] = cfg.tasks.map(([title, priority], i) => ({
    id: id('task'),
    title,
    priority,
    date: addDays(today, i < 2 ? 0 : i - 1),
    done: i === 3,
    goalId: i === 2 || i === 3 ? checklistId : undefined,
  }))

  const accounts = [
    { id: 'acc-cash', name: 'Cash', kind: 'cash' as const, opening: 25000 },
    { id: 'acc-bank', name: 'Bank account', kind: 'bank' as const, opening: 12000 },
  ]
  const txns: Txn[] = []
  for (const [source, label, amount] of cfg.income) {
    txns.push({ id: id('tx'), date: `${month}-02`, amount, kind: 'income', category: source, source, accountId: 'acc-bank', note: label })
  }
  for (let back = 0; back < 20; back++) {
    const [category, label, amount] = cfg.spending[Math.floor(rand() * cfg.spending.length)]
    txns.push({ id: id('tx'), date: addDays(today, -back), amount: Math.round(amount * (0.7 + rand() * 0.6)), kind: 'expense', category, accountId: 'acc-cash', note: label })
  }
  txns.push({ id: id('tx'), date: addDays(today, -3), amount: Math.round(cfg.saveTarget * 0.4), kind: 'saving', category: 'Savings', accountId: 'acc-bank', note: 'Savings top-up' })

  const income = cfg.income.reduce((s, [, , a]) => s + a, 0)

  // Business HQ sample, only for the setups that earn from clients or content. Names are made up.
  const works = setup === 'creator' || setup === 'freelancer'
  const deal = (brand: string, title: string, stage: Deal['stage'], value: number, source: string, closeBack?: number): Deal => ({
    id: id('deal'), brand, title, stage, value, source, created: addDays(today, -20), closedOn: closeBack === undefined ? undefined : addDays(today, -closeBack),
  })
  const deals: Deal[] = works
    ? [
        deal('Sample Skincare Co', 'Launch reel', 'negotiating', 25000, 'Brand deal'),
        deal('Example Studio', 'Monthly retainer', 'talking', 40000, 'Client work'),
        deal('Demo Foods', 'Story set', 'lead', 8000, 'Brand deal'),
        deal('Mock Apparel', 'Reel and 3 stories', 'won', 30000, 'Brand deal', 4),
        deal('Test Agency', 'Landing page', 'won', 15000, 'Client work', 9),
      ]
    : []
  const deadlines: Deadline[] = works
    ? [
        { id: id('dl'), title: 'Deliver launch reel draft', due: addDays(today, 2), done: false },
        { id: id('dl'), title: 'Send retainer proposal', due: addDays(today, -1), done: false },
      ]
    : []
  const kpis: Kpi[] = works
    ? [
        { id: id('kpi'), name: 'Reels posted', target: 12, values: { [month]: 4 } },
        { id: id('kpi'), name: 'New leads', target: 10, values: { [month]: 3 } },
      ]
    : []

  return {
    ...data,
    deals,
    deadlines,
    kpis,
    habits,
    habitLogs,
    yearlyGoals: yearly,
    monthlyGoals: goals,
    tasks,
    accounts,
    txns,
    budgets: budgetTemplate('50-30-20', income),
    holdings: cfg.holdings.map(([name, kind, invested, current]) => ({ id: id('hold'), name, kind, invested, current })),
    settings: { ...data.settings, setup, onboarded: true },
  }
}
