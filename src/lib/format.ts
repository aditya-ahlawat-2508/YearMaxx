export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'CAD', 'AUD'] as const

// Indian digit grouping for rupees, standard grouping for the rest.
export const money = (value: number, currency: string): string =>
  new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value)

export const percent = (ratio: number | null): string => (ratio === null ? '–' : `${Math.round(ratio * 100)}%`)

let counter = 0
export const uid = (): string => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`
