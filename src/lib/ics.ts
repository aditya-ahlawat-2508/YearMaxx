import type { AppData } from './types'
import { addDays } from './dates'

// A plain .ics file. Google Calendar, Apple Calendar and Outlook all import it.
// This is a one-way export: changes made in the calendar do not come back.

const compact = (date: string) => date.replaceAll('-', '')

const escapeText = (s: string) => s.replaceAll('\\', '\\\\').replaceAll(';', '\;').replaceAll(',', '\\,').replaceAll(/\r?\n/g, '\\n')

type Event = { uid: string; date: string; title: string }

export const calendarEvents = (d: AppData): Event[] => [
  ...d.tasks.filter((t) => !t.done).map((t) => ({ uid: `task-${t.id}`, date: t.date, title: t.title })),
  ...d.deadlines.filter((x) => !x.done).map((x) => ({ uid: `deadline-${x.id}`, date: x.due, title: `Deadline: ${x.title}` })),
  ...d.invoices.filter((i) => i.status === 'sent').map((i) => ({ uid: `invoice-${i.id}`, date: i.due, title: `Invoice due: ${i.number} (${i.client})` })),
]

export const buildIcs = (d: AppData, stamp: string): string => {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//YearMaxx//Planner//EN', 'CALSCALE:GREGORIAN']
  for (const e of calendarEvents(d)) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@yearmaxx`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${escapeText(e.title)}`,
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}
