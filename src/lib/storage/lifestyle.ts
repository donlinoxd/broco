import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { ActivityLevel } from '@/lib/utils/tdee'

export type Lifestyle = {
  activityLevel: ActivityLevel
  sleepHours: number
  ifWindowHours: number | null  // null = no intermittent fasting
  waterTargetGlasses: number
}

export function saveLifestyle(lifestyle: Lifestyle): void {
  storage.set(STORAGE_KEYS.LIFESTYLE, JSON.stringify(lifestyle))
}

export function getLifestyle(): Lifestyle | null {
  const raw = storage.getString(STORAGE_KEYS.LIFESTYLE)
  return raw ? (JSON.parse(raw) as Lifestyle) : null
}
