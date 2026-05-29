import { describe, it, expect } from '@jest/globals'
import { FOOD101_LABELS, labelToFoodItem } from './food-labels'

describe('FOOD101_LABELS', () => {
  it('has exactly 101 entries', () => {
    expect(FOOD101_LABELS.length).toBe(101)
  })

  it('all entries are non-empty strings', () => {
    FOOD101_LABELS.forEach(label => {
      expect(typeof label).toBe('string')
      expect(label.length).toBeGreaterThan(0)
    })
  })
})

describe('labelToFoodItem', () => {
  it('returns a food item for known labels', () => {
    const result = labelToFoodItem('fried_rice')
    expect(result).not.toBeNull()
    expect(result!.caloriesPer100g).toBeGreaterThan(0)
  })

  it('returns null for unknown label', () => {
    expect(labelToFoodItem('xyz_unknown_food_xyz')).toBeNull()
  })

  it('returns a food item for chicken', () => {
    const result = labelToFoodItem('chicken_curry')
    expect(result).not.toBeNull()
  })
})
