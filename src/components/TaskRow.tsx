import { getData, setData } from '../lib/store'
import { deleteTask, toggleTask, updateTask } from '../lib/actions'
import type { Priority, Task } from '../lib/types'

const LABEL: Record<Priority, string> = { 1: 'High', 2: 'Medium', 3: 'Low' }

export const TaskRow = ({ task, compact = false }: { task: Task; compact?: boolean }) => (
  <li className={`task p${task.priority} ${task.done ? 'done' : ''}`}>
    <label className="check">
      <input type="checkbox" checked={task.done} onChange={() => setData(toggleTask(getData(), task.id))} aria-label={`Done: ${task.title}`} />
      <span className="box" aria-hidden="true" />
    </label>
    <span className="task-title">{task.title}</span>
    {!compact && (
      <>
        <button className="chip" title="Change priority" onClick={() => setData(updateTask(getData(), task.id, { priority: ((task.priority % 3) + 1) as Priority }))}>
          {LABEL[task.priority]}
        </button>
        <button className="btn ghost small-btn" aria-label={`Delete ${task.title}`} onClick={() => setData(deleteTask(getData(), task.id))}>✕</button>
      </>
    )}
  </li>
)
