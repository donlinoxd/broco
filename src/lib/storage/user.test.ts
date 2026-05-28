import { jest, describe, it, expect, beforeEach } from '@jest/globals'

// Mock MMKV before any imports that use it.
// Expose clearAll so beforeEach can reset state between tests.
let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (key: string, value: string) => mockStore.set(key, value),
    getString: (key: string) => mockStore.get(key),
    delete: (key: string) => mockStore.delete(key),
  })),
}))

import { saveUserProfile, getUserProfile, saveUserTargets, getUserTargets } from './user'
import type { UserProfile, UserTargets } from './user'

beforeEach(() => {
  mockStore = new Map()
})

const profile: UserProfile = {
  name: 'Lino',
  ageYears: 25,
  gender: 'male',
  heightCm: 175,
  currentWeightKg: 75,
  goalWeightKg: 70,
  goalType: 'lose',
}

const targets: UserTargets = {
  calories: 1500,
  proteinG: 131,
  carbsG: 131,
  fatG: 50,
}

describe('user profile storage', () => {
  it('returns null when no profile saved', () => {
    expect(getUserProfile()).toBeNull()
  })

  it('saves and retrieves user profile', () => {
    saveUserProfile(profile)
    expect(getUserProfile()).toEqual(profile)
  })
})

describe('user targets storage', () => {
  it('returns null when no targets saved', () => {
    expect(getUserTargets()).toBeNull()
  })

  it('saves and retrieves macro targets', () => {
    saveUserTargets(targets)
    expect(getUserTargets()).toEqual(targets)
  })
})
