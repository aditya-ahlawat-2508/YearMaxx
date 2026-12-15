import { useState } from 'react'
import { Card, Donut, ProgressBar, Sparkline } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { addAccount, addDebt, addHolding, addTxn, canAddTxn, deleteDebt, deleteHolding, deleteTxn, importRows, removeBudget, setBudget, updateHolding } from '../lib/actions'
import { EXPENSE_CATEGORIES, INCOME_SOURCES, accountBalance, allocation, budgetRows, budgetTemplate, guessMapping, holdingsTotals, incomeBySource, monthSummary, monthTxns, netWorth, parseCsv, rowsToImport, spendByCategory, type CsvMapping, type ImportRow } from '../lib/finance'
import { addMonths, monthKey, monthLabel, todayYmd } from '../lib/dates'
import { money, percent } from '../lib/format'
import { openPaywall, showToast } from '../lib/ui'
import type { AccountKind, HoldingKind, TxnKind } from '../lib/types'

type Tab = 'overview' | 'transactions' | 'budgets' | 'invest' | 'import'
const TABS: [Tab, string][] = [['overview', 'Overview'], ['transactions', 'Transactions'], ['budgets', 'Budgets'], ['invest', 'Investments and debts'], ['import', 'Import CSV']]

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="stat"><span className="muted small">{label}</span><strong>{value}</strong>{sub && <span className="muted small">{sub}</span>}</div>
)

const HBars = ({ rows, fmt }: { rows: { label: string; value: number }[]; fmt: (n: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="plain">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="row between"><span>{r.label}</span><span className="muted">{fmt(r.value)}</span></div>
          <ProgressBar value={r.value / max} />
        </li>
      ))}
    </ul>
  )
}

export const FinanceView = () => {
  const data = useData()
  const [tab, setTab] = useState<Tab>('overview')
  const [month, setMonth] = useState(monthKey(todayYmd()))
  const cur = data.settings.currency
  const fmt = (n: number) => money(n, cur)

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Finance HQ</h1><p className="muted">Typed or imported by you. No bank login.</p></div>
        <div className="row">
          <button className="btn ghost" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>‹</button>
          <span className="pill">{monthLabel(month)}</span>
          <button className="btn ghost" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}>›</button>
        </div>
      </header>
      <div className="month-chips" role="tablist">
        {TABS.map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'overview' && <Overview month={month} fmt={fmt} />}
      {tab === 'transactions' && <Transactions month={month} fmt={fmt} />}
      {tab === 'budgets' && <Budgets month={month} fmt={fmt} />}
      {tab === 'invest' && <Invest fmt={fmt} />}
      {tab === 'import' && <ImportCsv fmt={fmt} />}
    </div>
  )
}

const Overview = ({ month, fmt }: { month: string; fmt: (n: number) => string }) => {
  const data = useData()
  const s = monthSummary(data.txns, month)
  const spend = spendByCategory(data.txns, month)
  const income = incomeBySource(data.txns, month)
  const worth = netWorth(data)
  return (
    <>
      <div className="stats">
        <Stat label="Income" value={fmt(s.income)} />
        <Stat label="Spent" value={fmt(s.expense)} />
        <Stat label="Saved" value={fmt(s.saved)} sub={`Savings rate ${percent(s.savingsRate)}`} />
        <Stat label="Net worth" value={fmt(worth)} />
      </div>
      <div className="grid-2">
        <Card title="Spending by category">{spend.length === 0 ? <p className="muted">No spending this month.</p> : <HBars rows={spend.map((r) => ({ label: r.category, value: r.amount }))} fmt={fmt} />}</Card>
        <Card title="Income by source">{income.length === 0 ? <p className="muted">No income this month.</p> : <HBars rows={income.map((r) => ({ label: r.source, value: r.amount }))} fmt={fmt} />}</Card>
      </div>
      <Card title="Net worth over time"><Sparkline points={data.netWorth.map((p) => p.value)} /></Card>
      <Card title="Accounts" action={<AddAccount />}>
        <ul className="plain">{data.accounts.map((a) => <li key={a.id} className="row between"><span>{a.name} <span className="muted small">{a.kind}</span></span><strong>{fmt(accountBalance(a, data.txns))}</strong></li>)}</ul>
      </Card>
    </>
  )
}

const AddAccount = () => {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<AccountKind>('bank')
  const [opening, setOpening] = useState('')
  if (!open) return <button className="btn ghost" onClick={() => setOpen(true)}>＋ Account</button>
  return (
    <form className="row wrap" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; setData(addAccount(getData(), { name: name.trim(), kind, opening: Number(opening) || 0 })); setOpen(false); setName(''); setOpening('') }}>
      <input className="input" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Account name" />
      <select className="input narrow" value={kind} onChange={(e) => setKind(e.target.value as AccountKind)} aria-label="Account type">{['cash', 'bank', 'card', 'wallet', 'investment'].map((k) => <option key={k}>{k}</option>)}</select>
      <input className="input narrow" inputMode="decimal" placeholder="Opening balance" value={opening} onChange={(e) => setOpening(e.target.value)} aria-label="Opening balance" />
      <button className="btn" type="submit">Save</button>
    </form>
  )
}

const Transactions = ({ month, fmt }: { month: string; fmt: (n: number) => string }) => {
  const data = useData()
  const [kind, setKind] = useState<TxnKind>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [note, setNote] = useState('')
  const [accountId, setAccountId] = useState(data.accounts[0]?.id ?? '')
  const [filter, setFilter] = useState('all')
  const list = monthTxns(data.txns, month).filter((t) => filter === 'all' || t.kind === filter).sort((a, b) => b.date.localeCompare(a.date))
  const categories = kind === 'income' ? INCOME_SOURCES : kind === 'saving' ? ['Savings'] : EXPENSE_CATEGORIES

  const save = () => {
    const value = Number(amount)
    if (!value || value <= 0) return
    if (!canAddTxn(data)) return openPaywall('The free plan holds 100 transactions. Lifetime access removes the limit.')
    const date = monthKey(todayYmd()) === month ? todayYmd() : `${month}-01`
    setData(addTxn(getData(), { date, amount: value, kind, category: categories.includes(category) ? category : categories[0], source: kind === 'income' ? category : undefined, accountId, note: note.trim() || undefined }))
    setAmount('')
    setNote('')
  }

  return (
    <>
      <Card title="Add a transaction">
        <form className="row wrap" onSubmit={(e) => { e.preventDefault(); save() }}>
          <select className="input narrow" value={kind} onChange={(e) => { const k = e.target.value as TxnKind; setKind(k); setCategory(k === 'income' ? 'Salary' : k === 'saving' ? 'Savings' : 'Food') }} aria-label="Type">
            <option value="expense">Expense</option><option value="income">Income</option><option value="saving">Saving</option>
          </select>
          <input className="input narrow" inputMode="decimal" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount" />
          <select className="input narrow" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">{categories.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input narrow" value={accountId} onChange={(e) => setAccountId(e.target.value)} aria-label="Account">{data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <input className="input grow" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
          <button className="btn" type="submit">Add</button>
        </form>
        <p className="muted small">{data.txns.length} transactions saved{data.settings.plan === 'free' ? ' of 100 on the free plan' : ''}.</p>
      </Card>
      <Card title={`${monthLabel(month)} transactions`} action={
        <select className="input narrow" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter"><option value="all">All</option><option value="expense">Expenses</option><option value="income">Income</option><option value="saving">Savings</option></select>
      }>
        {list.length === 0 && <p className="muted">Nothing here yet.</p>}
        <ul className="plain txns">
          {list.map((t) => (
            <li key={t.id} className="row between">
              <span><strong>{t.category}</strong> <span className="muted small">{t.date.slice(5)} · {t.note ?? ''}</span></span>
              <span className="row">
                <span className={t.kind === 'income' ? 'pos' : ''}>{t.kind === 'income' ? '+' : '−'}{fmt(t.amount)}</span>
                <button className="btn ghost small-btn" aria-label="Delete transaction" onClick={() => setData(deleteTxn(getData(), t.id))}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

const Budgets = ({ month, fmt }: { month: string; fmt: (n: number) => string }) => {
  const data = useData()
  const rows = budgetRows(data.budgets, data.txns, month)
  const [category, setCat] = useState('Food')
  const [limit, setLimit] = useState('')
  const income = monthSummary(data.txns, month).income
  const template = (kind: '50-30-20' | 'zero-based') => {
    if (income <= 0) return showToast('Add this month’s income first, so the template knows what to split.')
    let next = getData()
    for (const b of budgetTemplate(kind, income)) next = setBudget(next, b.category, b.limit)
    setData(next)
  }
  return (
    <>
      <Card title="Starter templates">
        <div className="row wrap">
          <button className="btn ghost" onClick={() => template('50-30-20')}>50/30/20 split</button>
          <button className="btn ghost" onClick={() => template('zero-based')}>Zero-based split</button>
        </div>
      </Card>
      <Card title={`${monthLabel(month)} budgets`}>
        <form className="row wrap" onSubmit={(e) => { e.preventDefault(); const v = Number(limit); if (v > 0) { setData(setBudget(getData(), category, v)); setLimit('') } }}>
          <select className="input narrow" value={category} onChange={(e) => setCat(e.target.value)} aria-label="Category">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input className="input narrow" inputMode="decimal" placeholder="Monthly limit" value={limit} onChange={(e) => setLimit(e.target.value)} aria-label="Monthly limit" />
          <button className="btn" type="submit">Set</button>
        </form>
        <ul className="plain">
          {rows.map((r) => (
            <li key={r.category}>
              <div className="row between"><span>{r.category}</span><span className={r.ratio > 1 ? 'neg' : 'muted'}>{fmt(r.spent)} of {fmt(r.limit)}</span><button className="btn ghost small-btn" aria-label={`Remove ${r.category} budget`} onClick={() => setData(removeBudget(getData(), r.category))}>✕</button></div>
              <ProgressBar value={r.ratio} warn />
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

const KINDS: HoldingKind[] = ['sip', 'stock', 'fd', 'gold', 'crypto', 'other']

const Invest = ({ fmt }: { fmt: (n: number) => string }) => {
  const data = useData()
  const totals = holdingsTotals(data.holdings)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<HoldingKind>('sip')
  const [invested, setInvested] = useState('')
  const [current, setCurrent] = useState('')
  const [debtName, setDebtName] = useState('')
  const [balance, setBalance] = useState('')
  const [emi, setEmi] = useState('')
  return (
    <>
      <div className="stats">
        <Stat label="Invested" value={fmt(totals.invested)} />
        <Stat label="Current value" value={fmt(totals.current)} />
        <Stat label="Gain" value={fmt(totals.gain)} sub={totals.invested ? percent(totals.gain / totals.invested) : undefined} />
      </div>
      <div className="grid-2">
        <Card title="Allocation"><Donut parts={allocation(data.holdings).map((a) => ({ label: a.kind.toUpperCase(), value: a.value }))} /></Card>
        <Card title="Holdings">
          <form className="row wrap" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; setData(addHolding(getData(), { name: name.trim(), kind, invested: Number(invested) || 0, current: Number(current) || Number(invested) || 0 })); setName(''); setInvested(''); setCurrent('') }}>
            <input className="input grow" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Holding name" />
            <select className="input narrow" value={kind} onChange={(e) => setKind(e.target.value as HoldingKind)} aria-label="Holding type">{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            <input className="input narrow" inputMode="decimal" placeholder="Invested" value={invested} onChange={(e) => setInvested(e.target.value)} aria-label="Invested" />
            <input className="input narrow" inputMode="decimal" placeholder="Worth now" value={current} onChange={(e) => setCurrent(e.target.value)} aria-label="Current value" />
            <button className="btn" type="submit">Add</button>
          </form>
          <ul className="plain">
            {data.holdings.map((h) => (
              <li key={h.id} className="row between wrap">
                <span>{h.name} <span className="muted small">{h.kind}</span></span>
                <span className="row">
                  <input className="input narrow" inputMode="decimal" defaultValue={h.current} aria-label={`Current value of ${h.name}`} onBlur={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) setData(updateHolding(getData(), h.id, { current: v })) }} />
                  <span className="muted small">from {fmt(h.invested)}</span>
                  <button className="btn ghost small-btn" aria-label={`Delete ${h.name}`} onClick={() => setData(deleteHolding(getData(), h.id))}>✕</button>
                </span>
              </li>
            ))}
          </ul>
          <p className="muted small">Update “worth now” by hand. Live prices are a later add-on.</p>
        </Card>
      </div>
      <Card title="Debts and EMIs">
        <form className="row wrap" onSubmit={(e) => { e.preventDefault(); if (!debtName.trim()) return; setData(addDebt(getData(), { name: debtName.trim(), balance: Number(balance) || 0, emi: Number(emi) || 0 })); setDebtName(''); setBalance(''); setEmi('') }}>
          <input className="input grow" placeholder="Loan or card" value={debtName} onChange={(e) => setDebtName(e.target.value)} aria-label="Debt name" />
          <input className="input narrow" inputMode="decimal" placeholder="Balance" value={balance} onChange={(e) => setBalance(e.target.value)} aria-label="Balance" />
          <input className="input narrow" inputMode="decimal" placeholder="EMI per month" value={emi} onChange={(e) => setEmi(e.target.value)} aria-label="EMI" />
          <button className="btn" type="submit">Add</button>
        </form>
        <ul className="plain">
          {data.debts.map((d) => (
            <li key={d.id} className="row between">
              <span>{d.name} <span className="muted small">{d.emi ? `EMI ${fmt(d.emi)}${d.emi > 0 ? ` · about ${Math.ceil(d.balance / d.emi)} months left` : ''}` : ''}</span></span>
              <span className="row"><strong>{fmt(d.balance)}</strong><button className="btn ghost small-btn" aria-label={`Delete ${d.name}`} onClick={() => setData(deleteDebt(getData(), d.id))}>✕</button></span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

const FIELDS: [keyof CsvMapping, string][] = [['date', 'Date'], ['description', 'Description'], ['amount', 'Amount (+/−)'], ['debit', 'Debit'], ['credit', 'Credit']]

const ImportCsv = ({ fmt }: { fmt: (n: number) => string }) => {
  const data = useData()
  const [rows, setRows] = useState<string[][]>([])
  const [map, setMap] = useState<CsvMapping | null>(null)
  const [accountId, setAccountId] = useState(data.accounts[0]?.id ?? '')
  const [overrides, setOverrides] = useState<Record<number, string>>({})

  const load = async (file: File) => {
    const parsed = parseCsv(await file.text())
    if (parsed.length < 2) return showToast('That file has no rows to import.')
    setRows(parsed)
    setMap(guessMapping(parsed[0]))
    setOverrides({})
  }

  const result = map ? rowsToImport(rows, map, data.settings.csvRules) : null
  const preview: ImportRow[] = result ? result.ok.map((r, i) => ({ ...r, category: overrides[i] ?? r.category })) : []

  const run = () => {
    // Remember every category the person changed, keyed by the first word of the description.
    const learned: Record<string, string> = {}
    Object.entries(overrides).forEach(([i, cat]) => {
      const word = preview[Number(i)]?.description.toLowerCase().match(/[a-z]{3,}/)?.[0]
      if (word) learned[word] = cat
    })
    const out = importRows(getData(), preview, accountId, learned)
    setData(out.data)
    showToast(`Imported ${out.added}. Skipped ${out.duplicates} repeats${out.blocked ? `, ${out.blocked} over the free limit` : ''}.`)
    if (out.blocked) openPaywall('Some rows were not imported because the free plan holds 100 transactions.')
    setRows([])
    setMap(null)
  }

  return (
    <Card title="Import a bank statement (CSV)">
      <p className="muted small">Download a CSV from your bank’s website, then choose it here. Nothing leaves your device.</p>
      <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} aria-label="Choose CSV file" />
      {map && (
        <div className="stack">
          <div className="row wrap">
            {FIELDS.map(([key, label]) => (
              <label key={key} className="field">{label}
                <select className="input" value={map[key]} onChange={(e) => setMap({ ...map, [key]: Number(e.target.value) })}>
                  <option value={-1}>Not in file</option>
                  {rows[0].map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </label>
            ))}
            <label className="field">Into account
              <select className="input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>{data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
            </label>
          </div>
          <p className="muted small">{preview.length} rows ready, {result?.skipped ?? 0} unreadable rows skipped. Change a category and it is remembered next time.</p>
          <ul className="plain txns">
            {preview.slice(0, 12).map((r, i) => (
              <li key={i} className="row between wrap">
                <span>{r.date} · {r.description || '—'}</span>
                <span className="row">
                  {r.kind === 'expense' ? (
                    <select className="input narrow" value={r.category} onChange={(e) => setOverrides({ ...overrides, [i]: e.target.value })} aria-label="Category">{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                  ) : <span className="muted small">income</span>}
                  <span className={r.kind === 'income' ? 'pos' : ''}>{r.kind === 'income' ? '+' : '−'}{fmt(r.amount)}</span>
                </span>
              </li>
            ))}
          </ul>
          <button className="btn" disabled={preview.length === 0} onClick={run}>Import {preview.length} rows</button>
        </div>
      )}
    </Card>
  )
}
