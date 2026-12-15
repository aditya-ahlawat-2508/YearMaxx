import { useSyncExternalStore } from 'react'
import type { AppData } from './types'
import { emptyData } from './defaults'
import { todayYmd } from './dates'

const KEY = 'yearmaxx:v1'

const load = (): AppData => {
  const fresh = emptyData(Number(todayYmd().slice(0, 4)))
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh
    const saved = JSON.parse(raw) as Partial<AppData>
    // Merge so fields added in later versions still exist for old saves.
    return {
      ...fresh,
      ...saved,
      settings: { ...fresh.settings, ...saved.settings, reminders: { ...fresh.settings.reminders, ...saved.settings?.reminders } },
    }
  } catch {
    return fresh
  }
}

let data: AppData = load()
const listeners = new Set<() => void>()

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
  } catch {
    // Storage can be full or blocked; the app keeps working in memory.
  }
}

export const getData = () => data

export const setData = (next: AppData) => {
  data = next
  save()
  listeners.forEach((l) => l())
}

export const update = (fn: (d: AppData) => AppData) => setData(fn(data))

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useData = (): AppData => useSyncExternalStore(subscribe, getData)
