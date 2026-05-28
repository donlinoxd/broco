import { describe, it, expect } from '@jest/globals'
import {
  calculateBMR,
  calculateTDEE,
  calculateCalorieTarget,
  calculateMacros,
  ActivityLevel,
  GoalType,
} from './tdee'

describe('calculateBMR', () => {
  it('calculates male BMR using Mifflin-St Jeor', () => {
    // 25yo male, 75kg, 175cm → 10*75 + 6.25*175 - 5*25 + 5 = 750+1093.75-125+5 = 1723.75
    expect(calculateBMR(75, 175, 25, 'male')).toBeCloseTo(1724, 0)
  })

  it('calculates female BMR using Mifflin-St Jeor', () => {
    // 30yo female, 60kg, 165cm → 10*60 + 6.25*165 - 5*30 - 161 = 600+1031.25-150-161 = 1320.25
    expect(calculateBMR(60, 165, 30, 'female')).toBeCloseTo(1320, 0)
  })
})

describe('calculateTDEE', () => {
  it('applies sedentary multiplier (1.2)', () => {
    expect(calculateTDEE(1724, 'sedentary')).toBe(Math.round(1724 * 1.2))
  })

  it('applies moderate multiplier (1.55)', () => {
    expect(calculateTDEE(1724, 'moderate')).toBe(Math.round(1724 * 1.55))
  })
})

describe('calculateCalorieTarget', () => {
  it('subtracts 500 for lose goal', () => {
    expect(calculateCalorieTarget(2000, 'lose')).toBe(1500)
  })

  it('adds 300 for gain goal', () => {
    expect(calculateCalorieTarget(2000, 'gain')).toBe(2300)
  })

  it('returns TDEE unchanged for maintain goal', () => {
    expect(calculateCalorieTarget(2000, 'maintain')).toBe(2000)
  })

  it('floors calories at 1200 to prevent dangerous deficit', () => {
    expect(calculateCalorieTarget(1500, 'lose')).toBe(1200)
  })
})

describe('calculateMacros', () => {
  it('calculates protein/carbs/fat grams from calorie target for lose goal', () => {
    const result = calculateMacros(1500, 'lose')
    expect(result.calories).toBe(1500)
    // 35% protein: 1500*0.35/4 = 131g
    expect(result.proteinG).toBe(131)
    // 35% carbs: 1500*0.35/4 = 131g
    expect(result.carbsG).toBe(131)
    // 30% fat: 1500*0.30/9 = 50g
    expect(result.fatG).toBe(50)
  })

  it('calculates macros for gain goal', () => {
    const result = calculateMacros(2300, 'gain')
    expect(result.calories).toBe(2300)
    // 35% protein: 2300*0.35/4 = 201g
    expect(result.proteinG).toBe(201)
    // 45% carbs: 2300*0.45/4 = 259g
    expect(result.carbsG).toBe(259)
    // 20% fat: 2300*0.20/9 = 51g
    expect(result.fatG).toBe(51)
  })
})
