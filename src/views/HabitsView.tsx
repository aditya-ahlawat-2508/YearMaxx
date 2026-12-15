import { useState } from 'react'
import { Card } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { addHabit, deleteHabit, toggleHabit } from '../lib/actions'
import { addDays, DAY_NAMES, todayYmd } from '../lib/dates'
import { dailyStreak, weekCount } from '../lib/habits'

export const HabitsView = () => {
  const data = useData()
  const today = todayYmd()
  const [name, setName] = useState('')
  const [perWeek, setPerWeek] = useState(5)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  return (
    <div className="page">
      <header className="page-head"><h1>Habits</h1></header>

      <Card title="Add a habit">
        <form className="row" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; setData(addHabit(getData(), name, perWeek)); setName('') }}>
          <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} placeholder="Read 20 pages" aria-label="Habit name" />
          <select className="input narrow" value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))} aria-label="Days per week">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n} day{n > 1 ? 's' : ''} a week</option>)}
          </select>
          <button className="btn" type="submit">Add</button>
        </form>
      </Card>

      {data.habits.map((h) => {
        const dates = data.habitLogs[h.id] ?? []
        const streak = dailyStreak(dates, today)
        const doneThisWeek = weekCount(dates, today)
        const heat = Array.from({ length: 84 }, (_, i) => addDays(today, i - 83))
        const set = new Set(dates)
        return (
          <Card key={h.id} title={h.name} action={<button className="btn ghost small-btn" aria-label={`Delete habit ${h.name}`} onClick={() => setData(deleteHabit(getData(), h.id))}>✕</button>}>
            <div className="row between wrap">
              <span className="chip">🔥 {streak} day streak</span>
              <span className="muted">{doneThisWeek} of {h.perWeek} this week</span>
            </div>
            <div className="week-strip">
              {week.map((d) => {
                const on = set.has(d)
                return (
                  <button key={d} className={`day-dot ${on ? 'on' : ''} ${d === today ? 'today' : ''}`} onClick={() => setData(toggleHabit(getData(), h.id, d))} aria-pressed={on} aria-label={`${d} ${on ? 'done' : 'not done'}`}>
                    <span className="small">{DAY_NAMES[(new Date(d + 'T00:00').getDay() + 6) % 7][0]}</span>
                    <span>{on ? '✓' : ''}</span>
                  </button>
                )
              })}
            </div>
            <div className="heat" aria-label="Last twelve weeks">
              {heat.map((d) => <i key={d} className={set.has(d) ? 'on' : ''} title={d} />)}
            </div>
          </Card>
        )
      })}
      {data.habits.length === 0 && <p className="muted">No habits yet. Start with one you can do on a bad day.</p>}
    </div>
  )
}
