import type { Invoice, InvoiceItem } from './types'

export const invoiceTotals = (inv: Pick<Invoice, 'items' | 'taxPct'>) => {
  const subtotal = inv.items.reduce((s, i) => s + i.qty * i.rate, 0)
  const tax = Math.round(subtotal * inv.taxPct) / 100
  return { subtotal, tax, total: subtotal + tax }
}

// INV-2026-001, INV-2026-002 ... numbered per year.
export const nextInvoiceNumber = (invoices: Invoice[], year: number): string => {
  const prefix = `INV-${year}-`
  const used = invoices.filter((i) => i.number.startsWith(prefix)).map((i) => Number(i.number.slice(prefix.length)) || 0)
  return `${prefix}${String(Math.max(0, ...used) + 1).padStart(3, '0')}`
}

export const cleanItems = (items: InvoiceItem[]): InvoiceItem[] =>
  items.filter((i) => i.desc.trim() && i.qty > 0 && i.rate >= 0).map((i) => ({ ...i, desc: i.desc.trim() }))

export const isOverdue = (inv: Invoice, today: string) => inv.status === 'sent' && inv.due < today
