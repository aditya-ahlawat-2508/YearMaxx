import { useState } from 'react'
import { Card, HBars, ProgressBar } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { addDeadline, addDeal, addInvoice, addKpi, deleteDeadline, deleteDeal, deleteInvoice, deleteKpi, moveDeal, setInvoiceStatus, setKpiValue, toggleDeadline } from '../lib/actions'
import { DEAL_SOURCES, STAGES, deadlineState, openDeals, pipelineValue, revenueBySource, sortedDeadlines, wonIn, wonValue, winRate } from '../lib/business'
import { cleanItems, invoiceTotals, isOverdue, nextInvoiceNumber } from '../lib/invoice'
import { monthKey, todayYmd } from '../lib/dates'
import { money, percent } from '../lib/format'
import { go } from '../lib/route'
import type { DealStage, InvoiceItem } from '../lib/types'

type Tab = 'pipeline' | 'deadlines' | 'kpis' | 'invoices'
const TABS: [Tab, string][] = [['pipeline', 'Deals'], ['deadlines', 'Deadlines'], ['kpis', 'KPIs'], ['invoices', 'Invoices']]

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="stat"><span className="muted small">{label}</span><strong>{value}</strong>{sub && <span className="muted small">{sub}</span>}</div>
)

export const BusinessView = () => {
  const [tab, setTab] = useState<Tab>('pipeline')
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Business HQ</h1><p className="muted">Deals, deadlines, KPIs and invoices for your creator or freelance work.</p></div>
      </header>
      <div className="month-chips" role="tablist">
        {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'pipeline' && <Pipeline />}
      {tab === 'deadlines' && <Deadlines />}
      {tab === 'kpis' && <Kpis />}
      {tab === 'invoices' && <Invoices />}
    </div>
  )
}

const Pipeline = () => {
  const data = useData()
  const today = todayYmd()
  const cur = data.settings.currency
  const fmt = (n: number) => money(n, cur)
  const [brand, setBrand] = useState('')
  const [title, setTitle] = useState('')
  const [value, setValue] = useState('')
  const [source, setSource] = useState(DEAL_SOURCES[0])
  const month = monthKey(today)
  const year = today.slice(0, 4)
  const bySource = revenueBySource(data.deals, year)

  return (
    <>
      <div className="stats">
        <Stat label="Open pipeline" value={fmt(pipelineValue(data.deals))} sub={`${openDeals(data.deals).length} open deals`} />
        <Stat label="Won this month" value={fmt(wonValue(data.deals, month))} sub={`${wonIn(data.deals, month).length} deals`} />
        <Stat label={`Won in ${year}`} value={fmt(wonValue(data.deals, year))} />
        <Stat label="Win rate" value={percent(winRate(data.deals))} sub="won of closed" />
      </div>
      <Card title="Add a deal">
        <form className="row wrap" onSubmit={(e) => {
          e.preventDefault()
          if (!brand.trim()) return
          setData(addDeal(getData(), { brand, title: title || 'Collab', value: Number(value) || 0, source }, today))
          setBrand(''); setTitle(''); setValue('')
        }}>
          <input className="input grow" placeholder="Brand or client" value={brand} onChange={(e) => setBrand(e.target.value)} aria-label="Brand or client" />
          <input className="input grow" placeholder="What for (reel, retainer…)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Deal title" />
          <input className="input narrow" inputMode="decimal" placeholder="Value" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Deal value" />
          <select className="input narrow" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Income source">{DEAL_SOURCES.map((s) => <option key={s}>{s}</option>)}</select>
          <button className="btn" type="submit">Add</button>
        </form>
      </Card>
      <div className="pipeline">
        {STAGES.map((st) => {
          const deals = data.deals.filter((d) => d.stage === st.id)
          return (
            <section key={st.id} className="card stage" aria-label={st.label}>
              <div className="card-head"><h3>{st.label}</h3><span className="muted small">{deals.length}</span></div>
              {deals.length === 0 && <p className="muted small">Empty</p>}
              {deals.map((d) => (
                <div key={d.id} className="deal">
                  <strong>{d.brand}</strong>
                  <span className="muted small">{d.title} · {d.source}</span>
                  <span>{fmt(d.value)}</span>
                  <div className="row">
                    <select className="input" value={d.stage} aria-label={`Stage of ${d.brand}`} onChange={(e) => setData(moveDeal(getData(), d.id, e.target.value as DealStage, today))}>
                      {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                    <button className="btn ghost small-btn" aria-label={`Delete ${d.brand}`} onClick={() => setData(deleteDeal(getData(), d.id))}>✕</button>
                  </div>
                </div>
              ))}
            </section>
          )
        })}
      </div>
      <Card title={`Revenue by source, ${year}`}>
        {bySource.length === 0 ? <p className="muted">Win a deal to see where revenue comes from.</p> : <HBars rows={bySource.map((r) => ({ label: r.source, value: r.value }))} fmt={fmt} />}
        <p className="muted small">Won deals only. This does not add to Finance HQ, so record the money there when it arrives.</p>
      </Card>
    </>
  )
}

const STATE_LABEL = { done: 'Done', overdue: 'Overdue', today: 'Today', soon: 'Soon', later: '' } as const

const Deadlines = () => {
  const data = useData()
  const today = todayYmd()
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(today)
  const [dealId, setDealId] = useState('')
  const list = sortedDeadlines(data)
  return (
    <>
      <Card title="Add a content deadline">
        <form className="row wrap" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; setData(addDeadline(getData(), { title, due, dealId: dealId || undefined })); setTitle('') }}>
          <input className="input grow" placeholder="Reel for Brandea, due…" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Deadline title" />
          <input className="input narrow" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" />
          <select className="input narrow" value={dealId} onChange={(e) => setDealId(e.target.value)} aria-label="Linked deal">
            <option value="">No deal</option>
            {data.deals.map((d) => <option key={d.id} value={d.id}>{d.brand}</option>)}
          </select>
          <button className="btn" type="submit">Add</button>
        </form>
      </Card>
      <Card title="Deadlines">
        {list.length === 0 && <p className="muted">No deadlines yet.</p>}
        <ul className="tasks">
          {list.map((x) => {
            const state = deadlineState(x.done, x.due, today)
            const deal = data.deals.find((d) => d.id === x.dealId)
            return (
              <li key={x.id} className={`task ${x.done ? 'done' : ''}`}>
                <label className="check">
                  <input type="checkbox" checked={x.done} onChange={() => setData(toggleDeadline(getData(), x.id))} aria-label={`Done: ${x.title}`} />
                  <span className="box" />
                </label>
                <span className="task-title">{x.title}{deal ? <span className="muted small"> · {deal.brand}</span> : null}</span>
                <span className={`muted small ${state === 'overdue' ? 'neg' : ''}`}>{x.due}{STATE_LABEL[state] ? ` · ${STATE_LABEL[state]}` : ''}</span>
                <button className="btn ghost small-btn" aria-label="Delete deadline" onClick={() => setData(deleteDeadline(getData(), x.id))}>✕</button>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}

const Kpis = () => {
  const data = useData()
  const month = monthKey(todayYmd())
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')
  return (
    <>
      <Card title="Track a number each month">
        <form className="row wrap" onSubmit={(e) => { e.preventDefault(); if (!name.trim() || !(Number(target) > 0)) return; setData(addKpi(getData(), name, Number(target))); setName(''); setTarget('') }}>
          <input className="input grow" placeholder="Followers, reels posted, leads…" value={name} onChange={(e) => setName(e.target.value)} aria-label="KPI name" />
          <input className="input narrow" inputMode="decimal" placeholder="Monthly target" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="KPI target" />
          <button className="btn" type="submit">Add</button>
        </form>
      </Card>
      <div className="grid-2">
        {data.kpis.map((k) => {
          const value = k.values[month] ?? 0
          return (
            <Card key={k.id} title={k.name} action={<button className="btn ghost small-btn" aria-label={`Delete ${k.name}`} onClick={() => setData(deleteKpi(getData(), k.id))}>✕</button>}>
              <div className="row between"><span className="big">{value}</span><span className="muted">of {k.target}</span></div>
              <ProgressBar value={k.target ? value / k.target : 0} />
              <label className="field">This month
                <input className="input" inputMode="decimal" defaultValue={value || ''} key={`${k.id}-${month}`} onBlur={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) setData(setKpiValue(getData(), k.id, month, v)) }} />
              </label>
            </Card>
          )
        })}
      </div>
      {data.kpis.length === 0 && <p className="muted">No KPIs yet.</p>}
    </>
  )
}

const blankItem = (): InvoiceItem => ({ desc: '', qty: 1, rate: 0 })

const Invoices = () => {
  const data = useData()
  const today = todayYmd()
  const fmt = (n: number) => money(n, data.settings.currency)
  const [client, setClient] = useState('')
  const [due, setDue] = useState('')
  const [taxPct, setTaxPct] = useState('0')
  const [items, setItems] = useState<InvoiceItem[]>([blankItem()])
  const setItem = (i: number, patch: Partial<InvoiceItem>) => setItems(items.map((x, n) => (n === i ? { ...x, ...patch } : x)))

  const save = () => {
    const clean = cleanItems(items)
    if (!client.trim() || clean.length === 0) return
    const number = nextInvoiceNumber(data.invoices, Number(today.slice(0, 4)))
    setData(addInvoice(getData(), { number, client: client.trim(), issued: today, due: due || today, items: clean, taxPct: Number(taxPct) || 0 }))
    setClient(''); setDue(''); setItems([blankItem()])
  }

  return (
    <>
      <Card title="New invoice">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); save() }}>
          <div className="row wrap">
            <input className="input grow" placeholder="Client" value={client} onChange={(e) => setClient(e.target.value)} aria-label="Client" />
            <label className="field">Due<input className="input" type="date" value={due || today} onChange={(e) => setDue(e.target.value)} /></label>
            <label className="field">Tax %<input className="input narrow" inputMode="decimal" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} /></label>
          </div>
          {items.map((it, i) => (
            <div key={i} className="row wrap">
              <input className="input grow" placeholder="Description" value={it.desc} onChange={(e) => setItem(i, { desc: e.target.value })} aria-label={`Item ${i + 1} description`} />
              <input className="input narrow" inputMode="decimal" value={it.qty} onChange={(e) => setItem(i, { qty: Number(e.target.value) || 0 })} aria-label={`Item ${i + 1} quantity`} />
              <input className="input narrow" inputMode="decimal" placeholder="Rate" value={it.rate || ''} onChange={(e) => setItem(i, { rate: Number(e.target.value) || 0 })} aria-label={`Item ${i + 1} rate`} />
            </div>
          ))}
          <div className="row wrap">
            <button type="button" className="btn ghost" onClick={() => setItems([...items, blankItem()])}>＋ Line</button>
            <span className="muted">Total {fmt(invoiceTotals({ items, taxPct: Number(taxPct) || 0 }).total)}</span>
            <button className="btn" type="submit">Create invoice</button>
          </div>
          <p className="muted small">Add your name or business name for the invoice header in Themes and settings.</p>
        </form>
      </Card>
      <Card title="Invoices">
        {data.invoices.length === 0 && <p className="muted">No invoices yet.</p>}
        <ul className="plain">
          {[...data.invoices].reverse().map((inv) => (
            <li key={inv.id} className="row between wrap">
              <span><strong>{inv.number}</strong> · {inv.client} <span className="muted small">due {inv.due}</span></span>
              <span className="row wrap">
                <strong>{fmt(invoiceTotals(inv).total)}</strong>
                <span className={`pill ${isOverdue(inv, today) ? 'neg' : ''}`}>{isOverdue(inv, today) ? 'overdue' : inv.status}</span>
                <select className="input narrow" value={inv.status} aria-label={`Status of ${inv.number}`} onChange={(e) => setData(setInvoiceStatus(getData(), inv.id, e.target.value as typeof inv.status, today))}>
                  <option value="draft">Draft</option><option value="sent">Sent</option><option value="paid">Paid</option>
                </select>
                <button className="btn ghost small-btn" onClick={() => go('invoice', inv.id)}>Open / PDF</button>
                <button className="btn ghost small-btn" aria-label={`Delete ${inv.number}`} onClick={() => setData(deleteInvoice(getData(), inv.id))}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
