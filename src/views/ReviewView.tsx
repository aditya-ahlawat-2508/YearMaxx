import { useEffect, useRef, useState } from 'react'
import { Card } from '../components/charts'
import { getData, setData, useData } from '../lib/store'
import { setReview } from '../lib/actions'
import { addMonths, dayLabel, monthLabel, monthKey, todayYmd, weekDays } from '../lib/dates'
import { money } from '../lib/format'
import { monthReviewKey, periodStats, shiftWeek, summaryLines, weekKey, yearStats } from '../lib/review'
import { CARD_H, CARD_W, drawYearCard } from '../lib/yearcard'
import { go } from '../lib/route'
import { showToast } from '../lib/ui'

const FIELDS: ['wins' | 'lessons' | 'next', string][] = [['wins', 'Wins'], ['lessons', 'What I learned'], ['next', 'Next focus']]

export const ReviewView = () => {
  const data = useData()
  const today = todayYmd()
  const [kind, setKind] = useState<'week' | 'month'>('week')
  const [anchor, setAnchor] = useState(today) // a date for weeks, a month key for months
  const key = kind === 'week' ? anchor : monthKey(anchor)
  const reviewKey = kind === 'week' ? weekKey(anchor) : monthReviewKey(monthKey(anchor))
  const stats = periodStats(data, kind, key, today)
  const lines = summaryLines(stats, kind, key, (n) => money(n, data.settings.currency))
  const saved = data.reviews[reviewKey] ?? {}

  const move = (n: number) => setAnchor(kind === 'week' ? shiftWeek(anchor, n) : `${addMonths(monthKey(anchor), n)}-01`)
  const title = kind === 'week' ? `${dayLabel(weekDays(anchor)[0])} to ${dayLabel(weekDays(anchor)[6])}` : monthLabel(monthKey(anchor))

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Review</h1><p className="muted">{title}</p></div>
        <div className="row">
          <button className={`chip ${kind === 'week' ? 'on' : ''}`} onClick={() => setKind('week')}>Week</button>
          <button className={`chip ${kind === 'month' ? 'on' : ''}`} onClick={() => setKind('month')}>Month</button>
          <button className="btn ghost" aria-label="Previous period" onClick={() => move(-1)}>‹</button>
          <button className="btn ghost" aria-label="Next period" onClick={() => move(1)}>›</button>
        </div>
      </header>
      <Card title="Summary">
        <ul className="plain">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="muted small">Written from your numbers, with no AI model, so the same data always gives the same text.</p>
      </Card>
      <Card title="Your reflection">
        <div className="stack" key={reviewKey}>
          {FIELDS.map(([field, label]) => (
            <label key={field} className="field">{label}
              <textarea className="input" rows={3} defaultValue={saved[field] ?? ''} onBlur={(e) => { if (e.target.value !== (saved[field] ?? '')) setData(setReview(getData(), reviewKey, { [field]: e.target.value })) }} />
            </label>
          ))}
        </div>
      </Card>
      <YearCard year={Number(today.slice(0, 4))} />
    </div>
  )
}

const YearCard = ({ year }: { year: number }) => {
  const data = useData()
  const ref = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const { themeId, font } = data.settings
  const stats = yearStats(data, year)

  // Redraw when the data or the look changes, after the theme variables have been applied.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (ref.current) { drawYearCard(ref.current, stats); setReady(true) }
    })
    return () => cancelAnimationFrame(id)
  }, [stats, themeId, font])

  const download = () => {
    ref.current?.toBlob((blob) => {
      if (!blob) return showToast('Could not make the image.')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `yearmaxx-${year}.png`
      a.click()
      URL.revokeObjectURL(url)
    })
  }

  return (
    <Card title={`${year} in review`}>
      <p className="muted small">A card to post, in your current theme. It shows counts and percentages only, never money.</p>
      <canvas ref={ref} className="yearcard" width={CARD_W} height={CARD_H} aria-label={`Year in review card for ${year}`} />
      <div className="row wrap">
        <button className="btn" disabled={!ready} onClick={download}>Download image</button>
        <button className="btn ghost" onClick={() => go('report', String(year))}>Full year report (PDF)</button>
      </div>
    </Card>
  )
}
