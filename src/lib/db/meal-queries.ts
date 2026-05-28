import { eq, desc } from 'drizzle-orm'
import { db } from './index'
import { mealEntries } from './schema'
import type { MealType } from './schema'

export type MealEntry = typeof mealEntries.$inferSelect

export type NewMealEntry = {
  loggedDate: string  // 'YYYY-MM-DD'
  mealType: MealType
  foodName: string
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
  portionGrams: number
}

export type NutrientTotals = {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export async function logMeal(entry: NewMealEntry): Promise<void> {
  await db.insert(mealEntries).values({ ...entry, createdAt: Date.now() })
}

export async function getMealsByDate(date: string): Promise<MealEntry[]> {
  return db
    .select()
    .from(mealEntries)
    .where(eq(mealEntries.loggedDate, date))
    .orderBy(desc(mealEntries.createdAt))
}

export async function deleteMealEntry(id: number): Promise<void> {
  await db.delete(mealEntries).where(eq(mealEntries.id, id))
}

export function sumNutrients(meals: MealEntry[]): NutrientTotals {
  return meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      proteinG: acc.proteinG + m.proteinG,
      carbsG:   acc.carbsG + m.carbsG,
      fatG:     acc.fatG + m.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  )
}
