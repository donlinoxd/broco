import { jest, describe, it, expect, beforeEach } from '@jest/globals'

let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (k: string, v: string) => mockStore.set(k, v),
    getString: (k: string) => mockStore.get(k),
    remove: (k: string) => mockStore.delete(k),
  })),
}))

import { getWaterCount, setWaterCount, incrementWater, decrementWater } from './water'

beforeEach(() => { mockStore = new Map() })

describe('water tracking', () => {
  it('returns 0 when no count saved for date', () => {
    expect(getWaterCount('2026-05-29')).toBe(0)
  })

  it('saves and retrieves water count', () => {
    setWaterCount('2026-05-29', 5)
    expect(getWaterCount('2026-05-29')).toBe(5)
  })

  it('increments water count', () => {
    setWaterCount('2026-05-29', 3)
    expect(incrementWater('2026-05-29')).toBe(4)
    expect(getWaterCount('2026-05-29')).toBe(4)
  })

  it('decrements water count without going below 0', () => {
    setWaterCount('2026-05-29', 1)
    expect(decrementWater('2026-05-29')).toBe(0)
    expect(decrementWater('2026-05-29')).toBe(0)
  })

  it('tracks water separately per date', () => {
    setWaterCount('2026-05-29', 5)
    setWaterCount('2026-05-30', 3)
    expect(getWaterCount('2026-05-29')).toBe(5)
    expect(getWaterCount('2026-05-30')).toBe(3)
  })
})
