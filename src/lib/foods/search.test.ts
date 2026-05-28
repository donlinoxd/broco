import { describe, it, expect } from '@jest/globals'
import { searchFoods } from './search'

describe('searchFoods', () => {
  it('returns empty array for empty query', () => {
    expect(searchFoods('')).toEqual([])
  })

  it('returns empty array for whitespace query', () => {
    expect(searchFoods('   ')).toEqual([])
  })

  it('returns results for matching query', () => {
    const results = searchFoods('chicken')
    expect(results.length).toBeGreaterThan(0)
    results.forEach(r => expect(r.name.toLowerCase()).toContain('chicken'))
  })

  it('is case-insensitive', () => {
    const lower = searchFoods('rice')
    const upper = searchFoods('RICE')
    expect(lower.length).toBe(upper.length)
    expect(lower.length).toBeGreaterThan(0)
  })

  it('returns no more than 20 results', () => {
    const results = searchFoods('a')
    expect(results.length).toBeLessThanOrEqual(20)
  })

  it('each result has required nutrition fields', () => {
    const results = searchFoods('egg')
    expect(results.length).toBeGreaterThan(0)
    const food = results[0]!
    expect(typeof food.id).toBe('string')
    expect(typeof food.name).toBe('string')
    expect(typeof food.caloriesPer100g).toBe('number')
    expect(typeof food.proteinPer100g).toBe('number')
    expect(typeof food.carbsPer100g).toBe('number')
    expect(typeof food.fatPer100g).toBe('number')
  })
})
