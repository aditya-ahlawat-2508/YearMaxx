import type { YearStats } from './review'
import { monthLabel } from './dates'

export const CARD_W = 1080
export const CARD_H = 1350

const cssVar = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

// Draws the shareable card in the current theme. It shows counts and percentages only, never money.
export const drawYearCard = (canvas: HTMLCanvasElement, s: YearStats) => {
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const bg = cssVar('--bg', '#fff5f7')
  const text = cssVar('--text', '#3b1f2b')
  const muted = cssVar('--muted', '#8a6b78')
  const accent = cssVar('--accent', '#d6336c')
  const track = cssVar('--border', '#ecd9df')
  const head = cssVar('--font-head', 'system-ui, sans-serif')
  const body = cssVar('--font-body', 'system-ui, sans-serif')

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  ctx.textAlign = 'center'

  ctx.fillStyle = muted
  ctx.font = `600 38px ${body}`
  ctx.fillText('MY YEAR IN REVIEW', CARD_W / 2, 150)
  ctx.fillStyle = text
  ctx.font = `800 150px ${head}`
  ctx.fillText(String(s.year), CARD_W / 2, 300)

  // Progress ring
  const cx = CARD_W / 2, cy = 545, r = 165, stroke = 40
  ctx.lineWidth = stroke
  ctx.lineCap = 'round'
  ctx.strokeStyle = track
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
  const ratio = Math.max(0, Math.min(1, s.score ?? 0))
  if (ratio > 0) {
    ctx.strokeStyle = accent
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio); ctx.stroke()
  }
  ctx.fillStyle = text
  ctx.font = `800 104px ${head}`
  ctx.fillText(s.score === null ? '–' : `${Math.round(ratio * 100)}%`, cx, cy + 22)
  ctx.fillStyle = muted
  ctx.font = `500 34px ${body}`
  ctx.fillText('of my yearly goals', cx, cy + 72)

  // Stats
  const rows: [string, string][] = [
    [plural(s.tasksDone, 'task', 'tasks'), 'finished'],
    [plural(s.habitCheckIns, 'habit tick', 'habit ticks'), 'logged'],
    [s.bestHabit ? plural(s.bestHabit.days, 'day', 'days') : '–', s.bestHabit ? `best streak · ${s.bestHabit.name}` : 'best streak'],
    [`${s.goalsDone} of ${s.goalsTotal}`, 'monthly goals completed'],
    [s.bestMonth ? monthLabel(s.bestMonth.month).split(' ')[0] : '–', 'best month'],
  ]
  let y = 800
  for (const [big, small] of rows) {
    ctx.fillStyle = text
    ctx.font = `700 50px ${head}`
    ctx.fillText(big, cx, y)
    ctx.fillStyle = muted
    ctx.font = `500 28px ${body}`
    ctx.fillText(small, cx, y + 38)
    y += 94
  }

  ctx.fillStyle = accent
  ctx.font = `800 40px ${head}`
  ctx.fillText('YearMaxx', cx, CARD_H - 40)
}
