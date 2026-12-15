import { Card, ProgressBar } from '../components/charts'
import { useData } from '../lib/store'
import { XP_RULES, badges, levelFor, xpTotal } from '../lib/xp'

export const ProgressView = () => {
  const data = useData()
  const xp = xpTotal(data)
  const lv = levelFor(xp)
  const list = badges(data)
  return (
    <div className="page">
      <header className="page-head"><div><h1>Progress</h1><p className="muted">XP and badges are worked out from what you have done. Nothing to claim.</p></div></header>
      <Card title={`Level ${lv.level}`}>
        <div className="row between"><span className="big">{xp} XP</span><span className="muted">{lv.next - xp} to level {lv.level + 1}</span></div>
        <ProgressBar value={lv.ratio} />
        <p className="muted small">
          {XP_RULES.task} per task · {XP_RULES.habitCheckIn} per habit tick · {XP_RULES.monthlyGoalDone} per finished monthly goal · {XP_RULES.journalDay} per journal day · {XP_RULES.review} per review · {XP_RULES.dealWon} per deal won
        </p>
      </Card>
      <Card title={`Badges ${list.filter((b) => b.earned).length} of ${list.length}`}>
        <ul className="badges">
          {list.map((b) => (
            <li key={b.id} className={`badge ${b.earned ? 'on' : ''}`}>
              <span aria-hidden="true">{b.earned ? '★' : '☆'}</span>
              <strong>{b.label}</strong>
              <span className="muted small">{b.hint}</span>
              <span className="sr-only">{b.earned ? 'Earned' : 'Locked'}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
