import { jest, describe, it, expect } from '@jest/globals'

// Mock the database module before importing meal-queries
jest.mock('./index', () => ({
  db: {},
}))

import { sumNutrients } from './meal-queries'
import type { MealEntry } from './meal-queries'

const makeMeal = (overrides: Partial<MealEntry> = {}): MealEntry => ({
  id: 1,
  loggedDate: '2026-05-29',
  mealType: 'lunch',
  foodName: 'Chicken',
  calories: 200,
  proteinG: 30,
  carbsG: 0,
  fatG: 5,
  portionGrams: 100,
  createdAt: Date.now(),
  ...overrides,
})

describe('sumNutrients', () => {
  it('returns all zeros for empty array', () => {
    expect(sumNutrients([])).toEqual({ calories: 0, proteinG: 0, carbsG: 0, fatG: 0 })
  })

  it('returns single meal totals', () => {
    expect(sumNutrients([makeMeal()])).toEqual({
      calories: 200, proteinG: 30, carbsG: 0, fatG: 5,
    })
  })

  it('sums multiple meals', () => {
    const meals = [
      makeMeal({ calories: 200, proteinG: 30, carbsG: 0, fatG: 5 }),
      makeMeal({ calories: 400, proteinG: 10, carbsG: 50, fatG: 15 }),
    ]
    expect(sumNutrients(meals)).toEqual({
      calories: 600, proteinG: 40, carbsG: 50, fatG: 20,
    })
  })
})
