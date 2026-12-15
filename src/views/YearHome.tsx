import { Card, MonthBars, PaceLine, Ring } from '../components/charts'
import { TaskRow } from '../components/TaskRow'
import { useData } from '../lib/store'
import { go } from '../lib/route'
import { monthKey, monthLabel, shortMonth, todayYmd, yearElapsed } from '../lib/dates'
import { monthScore, monthlyBars, pace, yearScore } from '../lib/goals'
import { dailyStreak } from '../lib/habits'
import { getData, setData } from '../lib/store'
import { setSettings } from '../lib/actions'
import { percent } from '../lib/format'

const PACE_TEXT = { ahead: 'Ahead of pace', 'on-track': 'On track', behind: 'Behind pace', 'no-goals': 'Set a yearly goal to see your pace' }

export const YearHome = () => {
  const data = useData()
  const today = todayYmd()
  const year = data.settings.year
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
  const thisMonth = monthKey(today).startsWith(String(year)) ? monthKey(today) : months[0]
  const bars = monthlyBars(year, data)
  const yScore = yearScore(year, data)
  const mScore = monthScore(thisMonth, data)
  const elapsed = year === Number(today.slice(0, 4)) ? yearElapsed(year, today) : year < Number(today.slice(0, 4)) ? 1 : 0
  const state = pace(yScore, elapsed)
  const todays = data.tasks.filter((t) => t.date === today).sort((a, b) => Number(a.done) - Number(b.done) || a.priority - b.priority)
  const streaks = data.habits.map((h) => ({ h, n: dailyStreak(data.habitLogs[h.id] ?? [], today) })).filter((s) => s.n > 0).sort((a, b) => b.n - a.n)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Your {year}</h1>
          <p className="muted">{PACE_TEXT[state]}</p>
        </div>
        <div className="row">
          <button className="btn ghost" aria-label="Previous year" onClick={() => setData(setSettings(getData(), { year: year - 1 }))}>‹</button>
          <button className="btn ghost" aria-label="Next year" onClick={() => setData(setSettings(getData(), { year: year + 1 }))}>›</button>
        </div>
      </header>

      <div className="grid-2">
        <Card title="Goal rings">
          <div className="rings">
            <Ring value={mScore} label={shortMonth(thisMonth) + ' goals'} sub="this month" />
            <Ring value={yScore} label={`${year} goals`} sub="whole year" color="var(--accent-2)" />
          </div>
          <PaceLine actual={yScore} elapsed={elapsed} />
        </Card>
        <Card title="Today" action={<button className="btn ghost" onClick={() => go('day', today)}>Open day</button>}>
          {todays.length === 0 ? <p className="muted">Nothing planned today. Tap ＋ to add a task.</p> : <ul className="tasks">{todays.map((t) => <TaskRow key={t.id} task={t} compact />)}</ul>}
          {streaks.length > 0 && (
            <div className="streaks">
              {streaks.slice(0, 3).map(({ h, n }) => <span key={h.id} className="chip">🔥 {n} day{n === 1 ? '' : 's'} · {h.name}</span>)}
            </div>
          )}
        </Card>
      </div>

      <Card title="Twelve months">
        <div className="month-tiles">
          {months.map((m, i) => (
            <button key={m} className={`tile ${m === monthKey(today) ? 'now' : ''}`} onClick={() => go('month', m)}>
              <span className="tile-month">{shortMonth(m)}</span>
              <span className="tile-score">{percent(bars[i])}</span>
              <span className="muted small">{data.tasks.filter((t) => monthKey(t.date) === m).length} tasks</span>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Completion by month" action={<span className="muted small">{monthLabel(thisMonth)}</span>}>
        <MonthBars values={bars} labels={months.map(shortMonth)} current={months.indexOf(thisMonth)} />
      </Card>
    </div>
  )
}
