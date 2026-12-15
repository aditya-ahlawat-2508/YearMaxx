import { useState } from 'react'
import { Card, ProgressBar } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { go } from '../lib/route'
import { addMonths, DAY_NAMES, monthGrid, monthKey, monthLabel, shortMonth, todayYmd } from '../lib/dates'
import { goalCurrent, goalProgress, goalTarget, monthScore } from '../lib/goals'
import { setDayNote } from '../lib/actions'
import { Ring } from '../components/charts'

export const MonthView = ({ month: param }: { month: string }) => {
  const data = useData()
  const today = todayYmd()
  const month = /^\d{4}-\d{2}$/.test(param) ? param : monthKey(today)
  const year = Number(month.slice(0, 4))
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
  const goals = data.monthlyGoals.filter((g) => g.month === month && !g.archived)
  const [focusDraft, setFocusDraft] = useState<string | null>(null)
  const focus = data.dayNotes[month]?.note ?? ''

  return (
    <div className="page">
      <header className="page-head">
        <h1>{monthLabel(month)}</h1>
        <div className="row">
          <button className="btn ghost" aria-label="Previous month" onClick={() => go('month', addMonths(month, -1))}>‹</button>
          <button className="btn ghost" onClick={() => go('month', monthKey(today))}>Today</button>
          <button className="btn ghost" aria-label="Next month" onClick={() => go('month', addMonths(month, 1))}>›</button>
        </div>
      </header>

      <div className="month-chips" role="tablist" aria-label="Jump to month">
        {months.map((m) => (
          <button key={m} role="tab" aria-selected={m === month} className={`chip ${m === month ? 'on' : ''}`} onClick={() => go('month', m)}>{shortMonth(m)}</button>
        ))}
      </div>

      <div className="grid-2 wide-left">
        <Card title="Calendar">
          <div className="cal">
            {DAY_NAMES.map((d) => <div key={d} className="cal-head">{d}</div>)}
            {monthGrid(month).map((date, i) => {
              if (!date) return <div key={i} className="cal-cell empty" />
              const tasks = data.tasks.filter((t) => t.date === date)
              const open = tasks.filter((t) => !t.done).length
              return (
                <button key={date} className={`cal-cell ${date === today ? 'today' : ''}`} onClick={() => go('day', date)} aria-label={`${date}, ${tasks.length} tasks`}>
                  <span>{Number(date.slice(8))}</span>
                  {tasks.length > 0 && <span className={`pip ${open === 0 ? 'all' : ''}`}>{open === 0 ? '✓' : open}</span>}
                </button>
              )
            })}
          </div>
        </Card>

        <div className="stack">
          <Card title="Month goals" action={<button className="btn ghost" onClick={() => go('goals', month)}>Manage</button>}>
            <div className="rings"><Ring value={monthScore(month, data)} size={110} label="Month score" /></div>
            {goals.length === 0 && <p className="muted">No goals yet. Add some in Goals.</p>}
            <ul className="plain">
              {goals.map((g) => (
                <li key={g.id}>
                  <div className="row between"><span>{g.title}</span><span className="muted small">{goalCurrent(g, data)}/{goalTarget(g, data)}</span></div>
                  <ProgressBar value={goalProgress(g, data)} />
                </li>
              ))}
            </ul>
          </Card>
          <Card title="Focus for the month">
            <textarea
              className="input"
              rows={3}
              placeholder="One line that keeps the month on track"
              value={focusDraft ?? focus}
              onChange={(e) => setFocusDraft(e.target.value)}
              onBlur={() => {
                if (focusDraft !== null) setData(setDayNote(getData(), month, { note: focusDraft }))
                setFocusDraft(null)
              }}
            />
          </Card>
        </div>
      </div>
    </div>
  )
}
