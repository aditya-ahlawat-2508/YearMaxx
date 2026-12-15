import { useState } from 'react'
import { getData, setData, useData } from '../lib/store'
import { addTask } from '../lib/actions'
import type { Priority } from '../lib/types'

export const AddTask = ({ date, placeholder = 'Add a task' }: { date: string; placeholder?: string }) => {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>(2)
  const [goalId, setGoalId] = useState('')
  const data = useData()
  // Only checklist goals of this day's month can be fed by tasks.
  const goals = data.monthlyGoals.filter((g) => g.month === date.slice(0, 7) && g.type === 'checklist' && !g.archived)
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        setData(addTask(getData(), { title, date, priority, goalId: goalId || undefined }))
        setTitle('')
      }}
    >
      <input className="input grow" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      <select className="input narrow" value={priority} onChange={(e) => setPriority(Number(e.target.value) as Priority)} aria-label="Priority">
        <option value={1}>High</option>
        <option value={2}>Medium</option>
        <option value={3}>Low</option>
      </select>
      {goals.length > 0 && (
        <select className="input narrow" value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Counts toward goal">
          <option value="">No goal</option>
          {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
        </select>
      )}
      <button className="btn" type="submit">Add</button>
    </form>
  )
}
