import { jest, describe, it, expect, beforeEach } from '@jest/globals'

let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (k: string, v: string) => mockStore.set(k, v),
    getString: (k: string) => mockStore.get(k),
    delete: (k: string) => mockStore.delete(k),
  })),
}))

import {
  saveOnboardingDraft,
  getOnboardingDraft,
  clearOnboardingDraft,
} from './onboarding-draft'

beforeEach(() => { mockStore = new Map() })

describe('onboarding draft', () => {
  it('returns empty object when nothing saved', () => {
    expect(getOnboardingDraft()).toEqual({})
  })

  it('saves and retrieves partial draft', () => {
    saveOnboardingDraft({ goalType: 'lose', currentWeightKg: 80 })
    expect(getOnboardingDraft()).toEqual({ goalType: 'lose', currentWeightKg: 80 })
  })

  it('merges new fields with existing draft', () => {
    saveOnboardingDraft({ goalType: 'lose' })
    const existing = getOnboardingDraft()
    saveOnboardingDraft({ ...existing, activityLevel: 'moderate' })
    const result = getOnboardingDraft()
    expect(result.goalType).toBe('lose')
    expect(result.activityLevel).toBe('moderate')
  })

  it('clears the draft', () => {
    saveOnboardingDraft({ goalType: 'gain' })
    clearOnboardingDraft()
    expect(getOnboardingDraft()).toEqual({})
  })
})
