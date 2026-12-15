import type { ReactNode } from 'react'
import { go, type View } from '../lib/route'
import { openQuickAdd } from '../lib/ui'

const NAV: { view: View; label: string; icon: string }[] = [
  { view: 'home', label: 'Year', icon: '◎' },
  { view: 'month', label: 'Month', icon: '▦' },
  { view: 'week', label: 'Week', icon: '☰' },
  { view: 'day', label: 'Day', icon: '☀' },
  { view: 'habits', label: 'Habits', icon: '↻' },
  { view: 'goals', label: 'Goals', icon: '◆' },
  { view: 'finance', label: 'Finance', icon: '₹' },
  { view: 'business', label: 'Business', icon: '◈' },
  { view: 'journal', label: 'Journal', icon: '✎' },
  { view: 'review', label: 'Review', icon: '⟲' },
  { view: 'progress', label: 'Progress', icon: '★' },
  { view: 'settings', label: 'Themes', icon: '✦' },
]

export const Shell = ({ view, children }: { view: View; children: ReactNode }) => (
  <div className="shell">
    <nav className="nav" aria-label="Main">
      <div className="brand">YearMaxx</div>
      {NAV.map((n) => (
        <button key={n.view} className={`nav-item ${view === n.view ? 'active' : ''}`} onClick={() => go(n.view)} aria-current={view === n.view ? 'page' : undefined}>
          <span className="nav-icon" aria-hidden="true">{n.icon}</span>
          <span>{n.label}</span>
        </button>
      ))}
    </nav>
    <main className="main">{children}</main>
    <button className="fab" onClick={openQuickAdd} aria-label="Quick add">＋</button>
  </div>
)
