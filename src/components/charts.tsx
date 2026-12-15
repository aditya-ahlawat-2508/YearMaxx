import type { ReactNode } from 'react'

// A ring that fills as progress goes from 0 to 1.
export const Ring = ({ value, size = 120, stroke = 12, label, sub, color = 'var(--accent)' }: { value: number | null; size?: number; stroke?: number; label?: string; sub?: string; color?: string }) => {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = value === null ? 0 : Math.max(0, Math.min(1, value))
  return (
    <div className="ring" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label ?? 'Progress'} ${value === null ? 'no goals yet' : Math.round(v * 100) + ' percent'}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="ring-num" fontSize={size / 4.2}>
          {value === null ? '–' : `${Math.round(v * 100)}%`}
        </text>
      </svg>
      {label && <div className="ring-label">{label}</div>}
      {sub && <div className="muted small">{sub}</div>}
    </div>
  )
}

export const ProgressBar = ({ value, color = 'var(--accent)', warn = false }: { value: number; color?: string; warn?: boolean }) => (
  <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
    <div style={{ width: `${Math.min(100, value * 100)}%`, background: warn && value > 1 ? 'var(--danger)' : color }} />
  </div>
)

// Twelve bars, one per month. null means no goals were set, drawn as a muted stub.
export const MonthBars = ({ values, labels, current }: { values: (number | null)[]; labels: string[]; current?: number }) => {
  const w = 480, h = 140, pad = 20, gap = 8
  const bw = (w - pad * 2 - gap * 11) / 12
  return (
    <svg viewBox={`0 0 ${w} ${h + 24}`} className="chart" role="img" aria-label="Goal completion by month">
      {values.map((v, i) => {
        const x = pad + i * (bw + gap)
        const bh = v === null ? 6 : Math.max(4, v * h)
        return (
          <g key={i}>
            <rect x={x} y={h - bh} width={bw} height={bh} rx={4} fill={v === null ? 'var(--border)' : 'var(--accent)'} opacity={i === current ? 1 : v === null ? 1 : 0.75} />
            <text x={x + bw / 2} y={h + 16} textAnchor="middle" className="axis" fontWeight={i === current ? 700 : 400}>
              {labels[i]}
            </text>
            {v !== null && (
              <text x={x + bw / 2} y={h - bh - 4} textAnchor="middle" className="axis">
                {Math.round(v * 100)}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

// Actual progress against the share of the year that has passed.
export const PaceLine = ({ actual, elapsed }: { actual: number | null; elapsed: number }) => (
  <div className="pace">
    <div className="pace-track">
      <div className="pace-actual" style={{ width: `${(actual ?? 0) * 100}%` }} />
      <div className="pace-mark" style={{ left: `${elapsed * 100}%` }} title="Share of the year passed" />
    </div>
    <div className="pace-legend small muted">
      <span>Progress {actual === null ? '–' : Math.round(actual * 100) + '%'}</span>
      <span>Year gone {Math.round(elapsed * 100)}%</span>
    </div>
  </div>
)

export const Donut = ({ parts, size = 150 }: { parts: { label: string; value: number }[]; size?: number }) => {
  const total = parts.reduce((s, p) => s + p.value, 0)
  const r = size / 2 - 14
  const c = 2 * Math.PI * r
  let offset = 0
  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Allocation">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={22} />
        {total > 0 &&
          parts.map((p, i) => {
            const len = (p.value / total) * c
            const el = (
              <circle key={p.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`var(--chart-${(i % 6) + 1})`} strokeWidth={22} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
            )
            offset += len
            return el
          })}
      </svg>
      <ul className="legend">
        {parts.map((p, i) => (
          <li key={p.label}>
            <span className="dot" style={{ background: `var(--chart-${(i % 6) + 1})` }} />
            {p.label}
            <span className="muted"> {total ? Math.round((p.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export const Sparkline = ({ points }: { points: number[] }) => {
  const w = 480, h = 120
  if (points.length < 2) return <div className="muted small">Add transactions across two months to see the line.</div>
  const min = Math.min(...points), max = Math.max(...points)
  const span = max - min || 1
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${(i / (points.length - 1)) * (w - 20) + 10} ${h - 10 - ((p - min) / span) * (h - 20)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="chart" role="img" aria-label="Net worth over time">
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const Card = ({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`card ${className}`}>
    {(title || action) && (
      <header className="card-head">
        {title && <h3>{title}</h3>}
        {action}
      </header>
    )}
    {children}
  </section>
)

// Labelled horizontal bars, scaled to the largest value.
export const HBars = ({ rows, fmt }: { rows: { label: string; value: number }[]; fmt: (n: number) => string }) => {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="plain">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="row between"><span>{r.label}</span><span className="muted">{fmt(r.value)}</span></div>
          <ProgressBar value={r.value / max} />
        </li>
      ))}
    </ul>
  )
}
