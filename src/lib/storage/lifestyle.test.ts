import { jest, describe, it, expect, beforeEach } from '@jest/globals'

let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (k: string, v: string) => mockStore.set(k, v),
    getString: (k: string) => mockStore.get(k),
    remove: (k: string) => mockStore.delete(k),
  })),
}))

import { saveLifestyle, getLifestyle } from './lifestyle'
import type { Lifestyle } from './lifestyle'

beforeEach(() => { mockStore = new Map() })

const lifestyle: Lifestyle = {
  activityLevel: 'moderate',
  sleepHours: 7,
  ifWindowHours: 16,
  waterTargetGlasses: 8,
}

describe('lifestyle storage', () => {
  it('returns null when nothing saved', () => {
    expect(getLifestyle()).toBeNull()
  })

  it('saves and retrieves lifestyle', () => {
    saveLifestyle(lifestyle)
    expect(getLifestyle()).toEqual(lifestyle)
  })

  it('allows null ifWindowHours (no fasting)', () => {
    saveLifestyle({ ...lifestyle, ifWindowHours: null })
    expect(getLifestyle()?.ifWindowHours).toBeNull()
  })
})
