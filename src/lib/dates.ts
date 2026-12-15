// All dates in the app are plain 'YYYY-MM-DD' strings in local time.

export const pad = (n: number) => String(n).padStart(2, '0')

export const ymd = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const parseYmd = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const todayYmd = () => ymd(new Date())

export const monthKey = (date: string) => date.slice(0, 7)

export const addDays = (date: string, n: number): string => {
  const d = parseYmd(date)
  d.setDate(d.getDate() + n)
  return ymd(d)
}

export const addMonths = (month: string, n: number): string => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export const daysInMonth = (month: string): number => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

// Monday-first week start.
export const weekStart = (date: string): string => {
  const d = parseYmd(date)
  const offset = (d.getDay() + 6) % 7
  return addDays(date, -offset)
}

export const weekDays = (date: string): string[] => {
  const start = weekStart(date)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return `${MONTH_NAMES[m - 1]} ${y}`
}

export const shortMonth = (month: string) => MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3)

export const dayLabel = (date: string) => {
  const d = parseYmd(date)
  return `${DAY_NAMES[(d.getDay() + 6) % 7]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)}`
}

// Every cell of a month grid, Monday first, with null for padding before day 1.
export const monthGrid = (month: string): (string | null)[] => {
  const first = `${month}-01`
  const lead = (parseYmd(first).getDay() + 6) % 7
  const cells: (string | null)[] = Array(lead).fill(null)
  for (let d = 1; d <= daysInMonth(month); d++) cells.push(`${month}-${pad(d)}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}

// Share of the year that has passed on a given date, from 0 to 1.
export const yearElapsed = (year: number, today: string): number => {
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  const now = parseYmd(today).getTime() + 86400000
  return Math.max(0, Math.min(1, (now - start) / (end - start)))
}
