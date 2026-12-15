import { Card } from '../components/charts'
import { AddTask } from '../components/AddTask'
import { TaskRow } from '../components/TaskRow'
import { useData } from '../lib/store'
import { go } from '../lib/route'
import { addDays, dayLabel, todayYmd, weekDays } from '../lib/dates'

export const WeekView = ({ date: param }: { date: string }) => {
  const data = useData()
  const today = todayYmd()
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today
  const days = weekDays(anchor)
  const priorities = data.tasks.filter((t) => days.includes(t.date) && t.priority === 1).sort((a, b) => Number(a.done) - Number(b.done))

  return (
    <div className="page">
      <header className="page-head">
        <h1>Week of {dayLabel(days[0])}</h1>
        <div className="row">
          <button className="btn ghost" aria-label="Previous week" onClick={() => go('week', addDays(anchor, -7))}>‹</button>
          <button className="btn ghost" onClick={() => go('week', today)}>This week</button>
          <button className="btn ghost" aria-label="Next week" onClick={() => go('week', addDays(anchor, 7))}>›</button>
        </div>
      </header>

      <Card title="To do this week">
        {priorities.length === 0 ? <p className="muted">Mark a task High priority and it shows up here.</p> : <ul className="tasks">{priorities.map((t) => <TaskRow key={t.id} task={t} compact />)}</ul>}
      </Card>

      <div className="week">
        {days.map((d) => {
          const tasks = data.tasks.filter((t) => t.date === d).sort((a, b) => Number(a.done) - Number(b.done) || a.priority - b.priority)
          return (
            <Card key={d} className={`week-col ${d === today ? 'today' : ''}`}>
              <button className="link day-link" onClick={() => go('day', d)}>{dayLabel(d)}</button>
              <ul className="tasks">{tasks.map((t) => <TaskRow key={t.id} task={t} compact />)}</ul>
              <AddTask date={d} placeholder="Add" />
            </Card>
          )
        })}
      </div>
    </div>
  )
}
