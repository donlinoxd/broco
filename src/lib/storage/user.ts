import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { Gender, GoalType } from '@/lib/utils/tdee'

export type UserProfile = {
  name?: string
  ageYears: number
  gender: Gender
  heightCm: number
  currentWeightKg: number
  goalWeightKg: number
  goalType: GoalType
}

export type UserTargets = {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export function saveUserProfile(profile: UserProfile): void {
  storage.set(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile))
}

export function getUserProfile(): UserProfile | null {
  const raw = storage.getString(STORAGE_KEYS.USER_PROFILE)
  return raw ? (JSON.parse(raw) as UserProfile) : null
}

export function saveUserTargets(targets: UserTargets): void {
  storage.set(STORAGE_KEYS.USER_TARGETS, JSON.stringify(targets))
}

export function getUserTargets(): UserTargets | null {
  const raw = storage.getString(STORAGE_KEYS.USER_TARGETS)
  return raw ? (JSON.parse(raw) as UserTargets) : null
}

export function isOnboardingDone(): boolean {
  return storage.getString(STORAGE_KEYS.ONBOARDING_DONE) === 'true'
}

export function setOnboardingDone(): void {
  storage.set(STORAGE_KEYS.ONBOARDING_DONE, 'true')
}
