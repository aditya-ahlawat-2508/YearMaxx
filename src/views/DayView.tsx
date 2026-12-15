import { useState } from 'react'
import { Card } from '../components/charts'
import { AddTask } from '../components/AddTask'
import { TaskRow } from '../components/TaskRow'
import { getData, setData, useData } from '../lib/store'
import { go } from '../lib/route'
import { addDays, dayLabel, todayYmd } from '../lib/dates'
import { addTxn, canAddTxn, rollOverTasks, setDayNote, toggleHabit } from '../lib/actions'
import { dailyStreak } from '../lib/habits'
import { EXPENSE_CATEGORIES } from '../lib/finance'
import { money } from '../lib/format'
import { openPaywall, showToast } from '../lib/ui'

const MOODS = ['😞', '😕', '😐', '🙂', '😄'] as const

// A prompt that changes by weekday, so the journal box never feels blank.
const PROMPTS = ['What is one thing that made today easier?', 'What did you finish that you are proud of?', 'What drained you today, and what would help?', 'Who helped you today?', 'What did you learn today?', 'What are you looking forward to?', 'What will you do differently next week?']

export const DayView = ({ date: param }: { date: string }) => {
  const data = useData()
  const today = todayYmd()
  const date = /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today
  const tasks = data.tasks.filter((t) => t.date === date).sort((a, b) => Number(a.done) - Number(b.done) || a.priority - b.priority)
  const topThree = tasks.filter((t) => !t.done).slice(0, 3)
  const note = data.dayNotes[date] ?? {}
  const yesterday = addDays(date, -1)
  const unfinishedYesterday = data.tasks.filter((t) => t.date === yesterday && !t.done).length
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [draft, setDraft] = useState<string | null>(null)
  const promptIndex = (new Date(date + 'T00:00').getDay() + 6) % 7

  const logSpend = () => {
    const value = Number(amount)
    if (!value || value <= 0) return
    if (!canAddTxn(data)) {
      openPaywall('The free plan holds 100 transactions. Lifetime access removes the limit.')
      return
    }
    setData(addTxn(getData(), { date, amount: value, kind: 'expense', category, accountId: data.accounts[0]?.id ?? 'acc-cash' }))
    setAmount('')
    showToast(`Logged ${money(value, data.settings.currency)} for ${category}`)
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>{date === today ? 'Today' : dayLabel(date)}</h1>
        <div className="row">
          <button className="btn ghost" aria-label="Previous day" onClick={() => go('day', addDays(date, -1))}>‹</button>
          <button className="btn ghost" onClick={() => go('day', today)}>Today</button>
          <button className="btn ghost" aria-label="Next day" onClick={() => go('day', addDays(date, 1))}>›</button>
        </div>
      </header>

      {unfinishedYesterday > 0 && (
        <div className="banner">
          <span>{unfinishedYesterday} unfinished task{unfinishedYesterday === 1 ? '' : 's'} from yesterday.</span>
          <button className="btn" onClick={() => setData(rollOverTasks(getData(), yesterday, date))}>Move to this day</button>
        </div>
      )}

      <div className="grid-2">
        <div className="stack">
          <Card title="Top three">
            {topThree.length === 0 ? <p className="muted">{tasks.length ? 'All done. Nice.' : 'Add a task to set your top three.'}</p> : <ol className="top3">{topThree.map((t) => <li key={t.id}>{t.title}</li>)}</ol>}
          </Card>
          <Card title="Tasks">
            <ul className="tasks">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul>
            <AddTask date={date} />
          </Card>
        </div>

        <div className="stack">
          <Card title="Habits">
            {data.habits.length === 0 && <p className="muted">Add habits in the Habits tab.</p>}
            <ul className="tasks">
              {data.habits.map((h) => {
                const dates = data.habitLogs[h.id] ?? []
                const done = dates.includes(date)
                const streak = dailyStreak(dates, today)
                return (
                  <li key={h.id} className={`task ${done ? 'done' : ''}`}>
                    <label className="check">
                      <input type="checkbox" checked={done} onChange={() => setData(toggleHabit(getData(), h.id, date))} aria-label={`Habit done: ${h.name}`} />
                      <span className="box" aria-hidden="true" />
                    </label>
                    <span className="task-title">{h.name}</span>
                    {streak > 0 && <span className="chip">🔥 {streak}</span>}
                  </li>
                )
              })}
            </ul>
          </Card>

          <Card title="Spend log">
            <form className="row" onSubmit={(e) => { e.preventDefault(); logSpend() }}>
              <input className="input grow" inputMode="decimal" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount spent" />
              <select className="input narrow" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <button className="btn" type="submit">Log</button>
            </form>
          </Card>

          <Card title="How was today?">
            <div className="moods">
              {MOODS.map((m, i) => (
                <button key={m} className={`mood ${note.mood === i + 1 ? 'on' : ''}`} aria-pressed={note.mood === i + 1} aria-label={`Mood ${i + 1} of 5`} onClick={() => setData(setDayNote(getData(), date, { mood: (i + 1) as 1 | 2 | 3 | 4 | 5 }))}>{m}</button>
              ))}
            </div>
            <label className="field">{PROMPTS[promptIndex]}
              <textarea
                className="input"
                rows={3}
                value={draft ?? note.note ?? ''}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => {
                  if (draft !== null) setData(setDayNote(getData(), date, { note: draft }))
                  setDraft(null)
                }}
              />
            </label>
          </Card>
        </div>
      </div>
    </div>
  )
}
