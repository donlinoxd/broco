import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { Gender, GoalType, ActivityLevel } from '@/lib/utils/tdee'

export type OnboardingDraft = {
  name?: string
  goalType?: GoalType
  currentWeightKg?: number
  goalWeightKg?: number
  ageYears?: number
  gender?: Gender
  heightCm?: number
  activityLevel?: ActivityLevel
  sleepHours?: number
  ifWindowHours?: number | null
  waterTargetGlasses?: number
}

export function saveOnboardingDraft(draft: OnboardingDraft): void {
  storage.set(STORAGE_KEYS.ONBOARDING_DRAFT, JSON.stringify(draft))
}

export function getOnboardingDraft(): OnboardingDraft {
  const raw = storage.getString(STORAGE_KEYS.ONBOARDING_DRAFT)
  return raw ? (JSON.parse(raw) as OnboardingDraft) : {}
}

export function clearOnboardingDraft(): void {
  storage.delete(STORAGE_KEYS.ONBOARDING_DRAFT)
}
