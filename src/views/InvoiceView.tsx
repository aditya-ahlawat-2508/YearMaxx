import { useData } from '../lib/store'
import { invoiceTotals } from '../lib/invoice'
import { money } from '../lib/format'
import { go } from '../lib/route'

export const InvoiceView = ({ id }: { id: string }) => {
  const data = useData()
  const inv = data.invoices.find((i) => i.id === id)
  const fmt = (n: number) => money(n, data.settings.currency)
  if (!inv) return <div className="page"><p>That invoice no longer exists.</p><button className="btn" onClick={() => go('business')}>Back to Business HQ</button></div>
  const t = invoiceTotals(inv)
  return (
    <div className="page">
      <div className="row no-print">
        <button className="btn ghost" onClick={() => go('business')}>← Back</button>
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <article className="paper">
        <header className="row between">
          <div><h1>Invoice</h1><p className="muted">{inv.number}</p></div>
          <strong>{data.settings.businessName || 'Your name or business'}</strong>
        </header>
        <div className="row between">
          <div><span className="muted small">Billed to</span><p><strong>{inv.client}</strong></p></div>
          <div className="right"><p><span className="muted small">Issued</span> {inv.issued}</p><p><span className="muted small">Due</span> {inv.due}</p><p><span className="muted small">Status</span> {inv.status}</p></div>
        </div>
        <table className="table">
          <thead><tr><th>Description</th><th className="right">Qty</th><th className="right">Rate</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {inv.items.map((it, i) => <tr key={i}><td>{it.desc}</td><td className="right">{it.qty}</td><td className="right">{fmt(it.rate)}</td><td className="right">{fmt(it.qty * it.rate)}</td></tr>)}
          </tbody>
        </table>
        <div className="totals">
          <div className="row between"><span>Subtotal</span><span>{fmt(t.subtotal)}</span></div>
          {inv.taxPct > 0 && <div className="row between"><span>Tax ({inv.taxPct}%)</span><span>{fmt(t.tax)}</span></div>}
          <div className="row between"><strong>Total</strong><strong>{fmt(t.total)}</strong></div>
        </div>
      </article>
    </div>
  )
}
