import { useState } from 'react'
import { Card, MonthBars, PaceLine, ProgressBar, Ring } from '../components/charts'
import { Modal } from '../components/Modal'
import { getData, setData, useData } from '../lib/store'
import { go } from '../lib/route'
import { addMonths, monthKey, monthLabel, shortMonth, todayYmd, yearElapsed } from '../lib/dates'
import { goalCurrent, goalProgress, goalTarget, monthScore, monthlyBars, pace, yearScore, yearlyProgress } from '../lib/goals'
import { addMonthlyGoal, addYearlyGoal, canAddMonthlyGoal, canAddYearlyGoal, deleteMonthlyGoal, deleteYearlyGoal, updateMonthlyGoal } from '../lib/actions'
import { openPaywall } from '../lib/ui'
import type { GoalType, MonthlyGoal } from '../lib/types'

const TYPE_LABEL: Record<GoalType, string> = { checklist: 'Checklist (done or not)', numeric: 'Number (reach a target)', habit: 'Habit (days done)', finance: 'Money (read from Finance HQ)' }

const PACE_TEXT = { ahead: 'Ahead of pace', 'on-track': 'On track', behind: 'Behind pace', 'no-goals': 'No yearly goals yet' }

const MonthlyGoalForm = ({ month, onClose }: { month: string; onClose: () => void }) => {
  const data = useData()
  const year = Number(month.slice(0, 4))
  const yearlies = data.yearlyGoals.filter((g) => g.year === year && !g.archived)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<GoalType>('numeric')
  const [target, setTarget] = useState(10)
  const [yearlyId, setYearlyId] = useState('')
  const [habitId, setHabitId] = useState(data.habits[0]?.id ?? '')
  const [financeKind, setFinanceKind] = useState<'saved' | 'income'>('saved')

  const save = () => {
    if (!title.trim()) return
    setData(addMonthlyGoal(getData(), { month, title, type, target, yearlyId: yearlyId || undefined, habitId: type === 'habit' ? habitId : undefined, financeKind: type === 'finance' ? financeKind : undefined }))
    onClose()
  }

  return (
    <Modal title={`New goal for ${monthLabel(month)}`} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); save() }}>
        <label className="field">Goal<input autoFocus className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Read 3 books" /></label>
        <label className="field">Kind
          <select className="input" value={type} onChange={(e) => setType(e.target.value as GoalType)}>
            {(Object.keys(TYPE_LABEL) as GoalType[]).map((k) => <option key={k} value={k}>{TYPE_LABEL[k]}</option>)}
          </select>
        </label>
        {type !== 'checklist' && <label className="field">{type === 'habit' ? 'Days to complete' : type === 'finance' ? 'Amount' : 'Target'}<input className="input" type="number" min={1} value={target} onChange={(e) => setTarget(Number(e.target.value))} /></label>}
        {type === 'habit' && (data.habits.length === 0 ? <p className="muted small">Add a habit first, then link it here.</p> : (
          <label className="field">Habit
            <select className="input" value={habitId} onChange={(e) => setHabitId(e.target.value)}>{data.habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
          </label>
        ))}
        {type === 'finance' && (
          <label className="field">Measured by
            <select className="input" value={financeKind} onChange={(e) => setFinanceKind(e.target.value as 'saved' | 'income')}>
              <option value="saved">Money saved this month</option>
              <option value="income">Income earned this month</option>
            </select>
          </label>
        )}
        <label className="field">Counts toward yearly goal
          <select className="input" value={yearlyId} onChange={(e) => setYearlyId(e.target.value)}>
            <option value="">None (month only)</option>
            {yearlies.map((y) => <option key={y.id} value={y.id}>{y.title}</option>)}
          </select>
        </label>
        <button className="btn" type="submit">Add goal</button>
      </form>
    </Modal>
  )
}

const YearlyGoalForm = ({ year, onClose }: { year: number; onClose: () => void }) => {
  const [title, setTitle] = useState('')
  const [mode, setMode] = useState<'sum' | 'milestone'>('milestone')
  const [target, setTarget] = useState(1000)
  return (
    <Modal title={`New ${year} goal`} onClose={onClose}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; setData(addYearlyGoal(getData(), { year, title, mode, target })); onClose() }}>
        <label className="field">Goal<input autoFocus className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Save for a laptop" /></label>
        <label className="field">How progress is measured
          <select className="input" value={mode} onChange={(e) => setMode(e.target.value as 'sum' | 'milestone')}>
            <option value="milestone">Average of its monthly goals</option>
            <option value="sum">Add up monthly amounts toward a total</option>
          </select>
        </label>
        {mode === 'sum' && <label className="field">Yearly total<input className="input" type="number" min={1} value={target} onChange={(e) => setTarget(Number(e.target.value))} /></label>}
        <button className="btn" type="submit">Add yearly goal</button>
      </form>
    </Modal>
  )
}

const GoalRow = ({ goal }: { goal: MonthlyGoal }) => {
  const data = useData()
  const cur = goalCurrent(goal, data)
  const target = goalTarget(goal, data)
  const manual = goal.type === 'numeric' || (goal.type === 'checklist' && !data.tasks.some((t) => t.goalId === goal.id))
  const yearly = data.yearlyGoals.find((y) => y.id === goal.yearlyId)
  return (
    <li className="goal">
      <div className="row between">
        <strong>{goal.title}</strong>
        <button className="btn ghost small-btn" aria-label={`Delete goal ${goal.title}`} onClick={() => setData(deleteMonthlyGoal(getData(), goal.id))}>✕</button>
      </div>
      <ProgressBar value={goalProgress(goal, data)} />
      <div className="row between wrap">
        <span className="muted small">{goal.type === 'finance' ? `${Math.round(cur)} of ${Math.round(target)}` : `${cur} of ${target}`}{yearly ? ` · toward “${yearly.title}”` : ''}</span>
        {manual && goal.type === 'numeric' && (
          <span className="row">
            <button className="btn ghost small-btn" aria-label="Decrease" onClick={() => setData(updateMonthlyGoal(getData(), goal.id, { current: Math.max(0, goal.current - 1) }))}>−</button>
            <button className="btn ghost small-btn" aria-label="Increase" onClick={() => setData(updateMonthlyGoal(getData(), goal.id, { current: goal.current + 1 }))}>＋</button>
          </span>
        )}
        {manual && goal.type === 'checklist' && (
          <label className="row small"><input type="checkbox" checked={goal.current >= 1} onChange={(e) => setData(updateMonthlyGoal(getData(), goal.id, { current: e.target.checked ? 1 : 0 }))} /> Done</label>
        )}
      </div>
      {goal.type === 'checklist' && !manual && <p className="muted small">Finishes when its linked tasks are ticked.</p>}
    </li>
  )
}

export const GoalsView = ({ month: param }: { month: string }) => {
  const data = useData()
  const today = todayYmd()
  const month = /^\d{4}-\d{2}$/.test(param) ? param : monthKey(today)
  const year = data.settings.year
  const [form, setForm] = useState<'monthly' | 'yearly' | null>(null)
  const goals = data.monthlyGoals.filter((g) => g.month === month && !g.archived)
  const yearlies = data.yearlyGoals.filter((g) => g.year === year && !g.archived)
  const yScore = yearScore(year, data)
  const elapsed = year === Number(today.slice(0, 4)) ? yearElapsed(year, today) : year < Number(today.slice(0, 4)) ? 1 : 0
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)

  const openMonthly = () => canAddMonthlyGoal(data, month) ? setForm('monthly') : openPaywall('The free plan allows 3 goals a month. Lifetime access removes the limit.')
  const openYearly = () => canAddYearlyGoal(data, year) ? setForm('yearly') : openPaywall('The free plan allows 3 yearly goals. Lifetime access removes the limit.')

  return (
    <div className="page">
      <header className="page-head">
        <h1>Goals</h1>
        <div className="row">
          <button className="btn ghost" aria-label="Previous month" onClick={() => go('goals', addMonths(month, -1))}>‹</button>
          <span className="pill">{monthLabel(month)}</span>
          <button className="btn ghost" aria-label="Next month" onClick={() => go('goals', addMonths(month, 1))}>›</button>
        </div>
      </header>

      <Card title="Progress">
        <div className="rings">
          <Ring value={monthScore(month, data)} label={shortMonth(month) + ' goals'} sub="this month" />
          <Ring value={yScore} label={`${year} goals`} sub={PACE_TEXT[pace(yScore, elapsed)]} color="var(--accent-2)" />
        </div>
        <PaceLine actual={yScore} elapsed={elapsed} />
        <MonthBars values={monthlyBars(year, data)} labels={months.map(shortMonth)} current={months.indexOf(month)} />
      </Card>

      <div className="grid-2">
        <Card title={`${monthLabel(month)} goals`} action={<button className="btn" onClick={openMonthly}>＋ Goal</button>}>
          {goals.length === 0 && <p className="muted">No goals this month. Add one, and link it to a yearly goal so it rolls up.</p>}
          <ul className="plain">{goals.map((g) => <GoalRow key={g.id} goal={g} />)}</ul>
        </Card>
        <Card title={`${year} goals`} action={<button className="btn" onClick={openYearly}>＋ Yearly goal</button>}>
          {yearlies.length === 0 && <p className="muted">Yearly goals collect your monthly goals into one big picture.</p>}
          <ul className="plain">
            {yearlies.map((y) => (
              <li key={y.id} className="goal">
                <div className="row between">
                  <strong>{y.title}</strong>
                  <button className="btn ghost small-btn" aria-label={`Delete yearly goal ${y.title}`} onClick={() => setData(deleteYearlyGoal(getData(), y.id))}>✕</button>
                </div>
                <ProgressBar value={yearlyProgress(y, data)} color="var(--accent-2)" />
                <span className="muted small">{Math.round(yearlyProgress(y, data) * 100)}% · {y.mode === 'sum' ? `total of ${y.target}` : 'average of monthly goals'} · {data.monthlyGoals.filter((g) => g.yearlyId === y.id).length} monthly goals linked</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {form === 'monthly' && <MonthlyGoalForm month={month} onClose={() => setForm(null)} />}
      {form === 'yearly' && <YearlyGoalForm year={year} onClose={() => setForm(null)} />}
    </div>
  )
}
