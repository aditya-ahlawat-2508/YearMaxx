import { useSyncExternalStore } from 'react'

export type View =
  | 'home' | 'month' | 'week' | 'day' | 'habits' | 'goals' | 'finance'
  | 'business' | 'journal' | 'review' | 'progress' | 'report' | 'invoice' | 'settings'
const VIEWS: View[] = [
  'home', 'month', 'week', 'day', 'habits', 'goals', 'finance',
  'business', 'journal', 'review', 'progress', 'report', 'invoice', 'settings',
]

export type Route = { view: View; param: string }

// Hash routes look like #/day/2027-03-10, so a refresh or a shared link lands on the same screen.
export const parseRoute = (hash: string): Route => {
  const [, view = 'home', param = ''] = hash.replace(/^#/, '').split('/')
  return { view: (VIEWS as string[]).includes(view) ? (view as View) : 'home', param }
}

export const go = (view: View, param = '') => {
  window.location.hash = param ? `#/${view}/${param}` : `#/${view}`
}

const subscribe = (l: () => void) => {
  window.addEventListener('hashchange', l)
  return () => window.removeEventListener('hashchange', l)
}

export const useRoute = (): Route => {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return parseRoute(hash)
}
