import { useSyncExternalStore } from 'react'

// Small shared UI state: the paywall, the toast and the quick-add sheet.
type Ui = { paywall: string | null; toast: string | null; quickOpen: boolean }

let ui: Ui = { paywall: null, toast: null, quickOpen: false }
const listeners = new Set<() => void>()
let toastTimer: ReturnType<typeof setTimeout> | undefined

const set = (patch: Partial<Ui>) => {
  ui = { ...ui, ...patch }
  listeners.forEach((l) => l())
}

export const openPaywall = (reason: string) => set({ paywall: reason })
export const closePaywall = () => set({ paywall: null })
export const openQuickAdd = () => set({ quickOpen: true })
export const closeQuickAdd = () => set({ quickOpen: false })

export const showToast = (message: string) => {
  clearTimeout(toastTimer)
  set({ toast: message })
  toastTimer = setTimeout(() => set({ toast: null }), 3200)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useUi = (): Ui => useSyncExternalStore(subscribe, () => ui)
