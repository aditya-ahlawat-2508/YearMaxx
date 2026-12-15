import type { Plan } from './types'

// Free and lifetime limits from the product plan. Voice caps are starting values to tune.
export const LIMITS: Record<Plan, { goals: number; themes: 'free' | 'all'; transactions: number; voicePerMonth: number }> = {
  free: { goals: 3, themes: 'free', transactions: 100, voicePerMonth: 5 },
  lifetime: { goals: Infinity, themes: 'all', transactions: Infinity, voicePerMonth: 100 },
}

export const LIFETIME_PRICE_INR = 99
