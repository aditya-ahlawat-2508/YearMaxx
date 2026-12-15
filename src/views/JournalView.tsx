import { useState } from 'react'
import { Card } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { setDayNote } from '../lib/actions'
import { dayLabel, todayYmd } from '../lib/dates'
import { go } from '../lib/route'

const PROMPTS = [
  'What was the best part of today?',
  'What is one thing you would do differently?',
  'What are you grateful for right now?',
  'What gave you energy today, and what drained it?',
  'What did you avoid, and why?',
  'What is one small win nobody saw?',
  'What do you want tomorrow to look like?',
  'Who helped you today?',
  'What did you learn?',
  'What are you proud of this week?',
  'What is on your mind that you have not said out loud?',
  'What would make tomorrow a good day?',
]
const MOODS = ['😞', '😕', '😐', '🙂', '😄']

const promptFor = (date: string) => PROMPTS[Math.floor(new Date(`${date}T00:00:00`).getTime() / 86400000) % PROMPTS.length]

export const JournalView = ({ date }: { date: string }) => {
  const data = useData()
  const day = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayYmd()
  const note = data.dayNotes[day] ?? {}
  const [search, setSearch] = useState('')

  const entries = Object.entries(data.dayNotes)
    .filter(([, n]) => (n.note ?? '').trim())
    .filter(([, n]) => !search.trim() || (n.note ?? '').toLowerCase().includes(search.trim().toLowerCase()))
    .sort(([a], [b]) => b.localeCompare(a))

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Journal</h1><p className="muted">{dayLabel(day)}</p></div>
        <input className="input narrow" type="date" value={day} onChange={(e) => e.target.value && go('journal', e.target.value)} aria-label="Journal date" />
      </header>
      <Card title="Today’s prompt">
        <p>{promptFor(day)}</p>
        <div className="moods">
          {MOODS.map((m, i) => (
            <button key={m} className={`mood ${note.mood === i + 1 ? 'on' : ''}`} aria-pressed={note.mood === i + 1} aria-label={`Mood ${i + 1} of 5`} onClick={() => setData(setDayNote(getData(), day, { mood: (i + 1) as 1 | 2 | 3 | 4 | 5 }))}>{m}</button>
          ))}
        </div>
        <textarea
          key={day}
          className="input"
          rows={7}
          defaultValue={note.note ?? ''}
          placeholder="Write freely. It saves when you click away."
          aria-label="Journal entry"
          onBlur={(e) => { if (e.target.value !== (note.note ?? '')) setData(setDayNote(getData(), day, { note: e.target.value })) }}
        />
      </Card>
      <Card title="Past entries" action={<input className="input narrow" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search entries" />}>
        {entries.length === 0 && <p className="muted">{search ? 'No entries match.' : 'Nothing written yet.'}</p>}
        <ul className="plain">
          {entries.map(([d, n]) => (
            <li key={d}>
              <button className="link" onClick={() => go('journal', d)}>{dayLabel(d)}</button>{n.mood ? ` ${MOODS[n.mood - 1]}` : ''}
              <p className="muted clamp">{n.note}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
