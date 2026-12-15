import { useData } from '../lib/store'
import { yearScore, monthScore, yearlyProgress } from '../lib/goals'
import { monthSummary } from '../lib/finance'
import { wonValue } from '../lib/business'
import { yearStats } from '../lib/review'
import { MONTH_NAMES } from '../lib/dates'
import { money, percent } from '../lib/format'
import { go } from '../lib/route'

export const ReportView = ({ year: param }: { year: string }) => {
  const data = useData()
  const year = Number(param) || data.settings.year
  const fmt = (n: number) => money(n, data.settings.currency)
  const stats = yearStats(data, year)
  const months = MONTH_NAMES.map((name, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`
    return { name, key, score: monthScore(key, data), money: monthSummary(data.txns, key) }
  })
  const totals = months.reduce((t, m) => ({ income: t.income + m.money.income, spent: t.spent + m.money.expense, saved: t.saved + m.money.saved }), { income: 0, spent: 0, saved: 0 })
  const yearly = data.yearlyGoals.filter((g) => g.year === year && !g.archived)

  return (
    <div className="page">
      <div className="row no-print">
        <button className="btn ghost" onClick={() => go('review')}>← Back</button>
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <article className="paper">
        <h1>{year} report</h1>
        <p className="muted">Yearly goals {percent(yearScore(year, data))} · {stats.tasksDone} tasks finished · {stats.habitCheckIns} habit ticks · {stats.journalDays} journal days</p>

        <h2>Yearly goals</h2>
        {yearly.length === 0 ? <p className="muted">No yearly goals.</p> : (
          <table className="table"><tbody>{yearly.map((g) => <tr key={g.id}><td>{g.title}</td><td className="right">{percent(yearlyProgress(g, data))}</td></tr>)}</tbody></table>
        )}

        <h2>Month by month</h2>
        <table className="table">
          <thead><tr><th>Month</th><th className="right">Goals</th><th className="right">Income</th><th className="right">Spent</th><th className="right">Saved</th></tr></thead>
          <tbody>
            {months.map((m) => <tr key={m.key}><td>{m.name}</td><td className="right">{percent(m.score)}</td><td className="right">{fmt(m.money.income)}</td><td className="right">{fmt(m.money.expense)}</td><td className="right">{fmt(m.money.saved)}</td></tr>)}
            <tr><td><strong>Total</strong></td><td /><td className="right"><strong>{fmt(totals.income)}</strong></td><td className="right"><strong>{fmt(totals.spent)}</strong></td><td className="right"><strong>{fmt(totals.saved)}</strong></td></tr>
          </tbody>
        </table>

        <h2>Habits</h2>
        <table className="table"><tbody>
          {data.habits.filter((h) => !h.archived).map((h) => <tr key={h.id}><td>{h.name}</td><td className="right">{(data.habitLogs[h.id] ?? []).filter((d) => d.startsWith(`${year}-`)).length} days</td></tr>)}
        </tbody></table>

        {data.deals.length > 0 && <><h2>Business</h2><p>Deals won in {year}: {fmt(wonValue(data.deals, String(year)))}</p></>}
      </article>
    </div>
  )
}
