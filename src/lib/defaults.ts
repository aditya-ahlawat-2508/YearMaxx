import type { AppData } from './types'

export const emptyData = (year: number): AppData => ({
  tasks: [],
  habits: [],
  habitLogs: {},
  monthlyGoals: [],
  yearlyGoals: [],
  dayNotes: {},
  accounts: [{ id: 'acc-cash', name: 'Cash', kind: 'cash', opening: 0 }],
  txns: [],
  budgets: [],
  holdings: [],
  debts: [],
  netWorth: [],
  settings: {
    themeId: 'blush-peony',
    font: 'rounded',
    density: 'comfortable',
    currency: 'INR',
    year,
    plan: 'free',
    onboarded: false,
    setup: 'blank',
    voiceUsed: {},
    csvRules: {},
  },
})
