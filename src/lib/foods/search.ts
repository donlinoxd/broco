import { COMMON_FOODS } from './common-foods'
import type { FoodItem } from './common-foods'

export type { FoodItem }

const MAX_RESULTS = 20

export function searchFoods(query: string): FoodItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return COMMON_FOODS
    .filter(f => f.name.toLowerCase().includes(q))
    .slice(0, MAX_RESULTS)
}

export function getFoodById(id: string): FoodItem | undefined {
  return COMMON_FOODS.find(f => f.id === id)
}

/** Calculate nutrition for a given portion size */
export function calcNutrition(food: FoodItem, portionGrams: number) {
  const ratio = portionGrams / 100
  return {
    calories: Math.round(food.caloriesPer100g * ratio),
    proteinG: Math.round(food.proteinPer100g * ratio * 10) / 10,
    carbsG:   Math.round(food.carbsPer100g   * ratio * 10) / 10,
    fatG:     Math.round(food.fatPer100g     * ratio * 10) / 10,
  }
}
