# Broco — Plan 3 of 5: Food Logging + Home Dashboard

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full food logging flow — Home dashboard showing daily macro progress, and the Log Food screen with all three input methods (manual search, barcode scanner, camera stub) — so users can log meals and see their progress in real time.

**Architecture:** Drizzle ORM queries feed the Home screen via `useFocusEffect`. Log screen has three tabs: Camera (stub viewfinder), Search (bundled food list), Barcode (Open Food Facts API, MMKV-cached). All three converge into a confirm card that saves to SQLite via Drizzle. Water tracking uses MMKV with date-stamped keys.

**Tech Stack:** Drizzle ORM (existing), expo-sqlite (existing), MMKV (existing), expo-camera (new install), NativeWind v4, expo-router

> ⚠️ **Note on Food101 AI camera:** The camera tab is implemented as a stub viewfinder in this plan. Food101 TFLite integration is deferred to Plan 4 (AI Coach) once the model file is obtained. The viewfinder UI and tab structure are built now so Plan 4 only needs to wire in the model.

---

## File Map

```
src/
  lib/
    db/
      meal-queries.ts               CREATE — Drizzle insert/select/delete + sumNutrients
      meal-queries.test.ts          CREATE — TDD tests for sumNutrients (pure function)
    foods/
      common-foods.ts               CREATE — ~50 bundled food items with nutrition data
      search.ts                     CREATE — searchFoods(query) helper
      search.test.ts                CREATE — TDD tests for search
    storage/
      water.ts                      CREATE — daily water count MMKV helpers
      water.test.ts                 CREATE — TDD tests
  app/
    (tabs)/
      index.tsx                     MODIFY — full home dashboard
      log.tsx                       MODIFY — Camera/Search/Barcode tabs + confirm flow
  components/
    MacroProgressBar.tsx            CREATE — colored progress bar with label + values
    MealSection.tsx                 CREATE — grouped meal list section
```

---

## Task 1: Meal Queries + Water Storage (TDD)

**Files:**
- Create: `src/lib/db/meal-queries.ts`
- Create: `src/lib/db/meal-queries.test.ts`
- Create: `src/lib/storage/water.ts`
- Create: `src/lib/storage/water.test.ts`

- [ ] **Step 1: Write failing tests for sumNutrients (pure function)**

```ts
// src/lib/db/meal-queries.test.ts
import { describe, it, expect } from '@jest/globals'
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
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npx jest src/lib/db/meal-queries.test.ts --no-coverage
```

Expected: `Cannot find module './meal-queries'`

- [ ] **Step 3: Implement meal-queries.ts**

```ts
// src/lib/db/meal-queries.ts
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
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx jest src/lib/db/meal-queries.test.ts --no-coverage
```

Expected: 3 tests passing.

- [ ] **Step 5: Write failing tests for water storage**

```ts
// src/lib/storage/water.test.ts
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
```

- [ ] **Step 6: Run tests — expect FAIL**

```bash
npx jest src/lib/storage/water.test.ts --no-coverage
```

Expected: `Cannot find module './water'`

- [ ] **Step 7: Implement water.ts**

```ts
// src/lib/storage/water.ts
import { storage } from './index'

function waterKey(date: string): string {
  return `water_${date}`
}

export function getWaterCount(date: string): number {
  const val = storage.getString(waterKey(date))
  return val ? parseInt(val, 10) : 0
}

export function setWaterCount(date: string, count: number): void {
  storage.set(waterKey(date), count.toString())
}

export function incrementWater(date: string): number {
  const next = getWaterCount(date) + 1
  setWaterCount(date, next)
  return next
}

export function decrementWater(date: string): number {
  const next = Math.max(0, getWaterCount(date) - 1)
  setWaterCount(date, next)
  return next
}
```

- [ ] **Step 8: Run all tests — expect all PASS**

```bash
npx jest --no-coverage
```

Expected: 29 tests passing (21 existing + 3 meal + 5 water).

- [ ] **Step 9: Commit**

```bash
git add src/lib/db/meal-queries.ts src/lib/db/meal-queries.test.ts src/lib/storage/water.ts src/lib/storage/water.test.ts
git commit -m "feat: meal log queries (Drizzle) + water tracker storage (TDD)"
```

---

## Task 2: Bundled Food Database + Search (TDD)

**Files:**
- Create: `src/lib/foods/common-foods.ts`
- Create: `src/lib/foods/search.ts`
- Create: `src/lib/foods/search.test.ts`

- [ ] **Step 1: Write failing tests for food search**

```ts
// src/lib/foods/search.test.ts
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
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npx jest src/lib/foods/search.test.ts --no-coverage
```

Expected: `Cannot find module './search'`

- [ ] **Step 3: Create common-foods.ts**

```ts
// src/lib/foods/common-foods.ts

export type FoodItem = {
  id: string
  name: string
  caloriesPer100g: number
  proteinPer100g: number
  carbsPer100g: number
  fatPer100g: number
  defaultPortionGrams: number
}

export const COMMON_FOODS: FoodItem[] = [
  // Grains
  { id: 'rice_white',       name: 'White Rice (cooked)',       caloriesPer100g: 130, proteinPer100g: 2.7,  carbsPer100g: 28.2, fatPer100g: 0.3,  defaultPortionGrams: 150 },
  { id: 'rice_brown',       name: 'Brown Rice (cooked)',       caloriesPer100g: 112, proteinPer100g: 2.6,  carbsPer100g: 23.5, fatPer100g: 0.9,  defaultPortionGrams: 150 },
  { id: 'oats',             name: 'Oats (dry)',                caloriesPer100g: 389, proteinPer100g: 17.0, carbsPer100g: 66.0, fatPer100g: 7.0,  defaultPortionGrams: 80  },
  { id: 'pasta_cooked',     name: 'Pasta (cooked)',            caloriesPer100g: 131, proteinPer100g: 5.0,  carbsPer100g: 25.0, fatPer100g: 1.1,  defaultPortionGrams: 200 },
  { id: 'bread_white',      name: 'White Bread',               caloriesPer100g: 265, proteinPer100g: 9.0,  carbsPer100g: 49.0, fatPer100g: 3.2,  defaultPortionGrams: 60  },
  { id: 'bread_whole',      name: 'Whole Wheat Bread',         caloriesPer100g: 247, proteinPer100g: 13.0, carbsPer100g: 41.0, fatPer100g: 3.4,  defaultPortionGrams: 60  },
  { id: 'quinoa',           name: 'Quinoa (cooked)',           caloriesPer100g: 120, proteinPer100g: 4.4,  carbsPer100g: 21.0, fatPer100g: 1.9,  defaultPortionGrams: 180 },
  { id: 'potato_baked',     name: 'Potato (baked)',            caloriesPer100g: 93,  proteinPer100g: 2.5,  carbsPer100g: 21.0, fatPer100g: 0.1,  defaultPortionGrams: 200 },
  { id: 'sweet_potato',     name: 'Sweet Potato (cooked)',     caloriesPer100g: 86,  proteinPer100g: 1.6,  carbsPer100g: 20.0, fatPer100g: 0.1,  defaultPortionGrams: 150 },
  { id: 'corn',             name: 'Corn (cooked)',             caloriesPer100g: 96,  proteinPer100g: 3.4,  carbsPer100g: 21.0, fatPer100g: 1.5,  defaultPortionGrams: 100 },
  // Proteins
  { id: 'chicken_breast',   name: 'Chicken Breast (cooked)',   caloriesPer100g: 165, proteinPer100g: 31.0, carbsPer100g: 0.0,  fatPer100g: 3.6,  defaultPortionGrams: 150 },
  { id: 'chicken_thigh',    name: 'Chicken Thigh (cooked)',    caloriesPer100g: 209, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 11.0, defaultPortionGrams: 150 },
  { id: 'beef_ground',      name: 'Ground Beef 80% (cooked)',  caloriesPer100g: 215, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 13.0, defaultPortionGrams: 150 },
  { id: 'beef_steak',       name: 'Beef Steak (cooked)',       caloriesPer100g: 271, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 18.0, defaultPortionGrams: 200 },
  { id: 'pork_tenderloin',  name: 'Pork Tenderloin (cooked)',  caloriesPer100g: 143, proteinPer100g: 24.0, carbsPer100g: 0.0,  fatPer100g: 4.5,  defaultPortionGrams: 150 },
  { id: 'salmon',           name: 'Salmon (cooked)',           caloriesPer100g: 208, proteinPer100g: 20.0, carbsPer100g: 0.0,  fatPer100g: 13.0, defaultPortionGrams: 150 },
  { id: 'tuna_canned',      name: 'Tuna (canned in water)',    caloriesPer100g: 109, proteinPer100g: 24.0, carbsPer100g: 0.0,  fatPer100g: 1.0,  defaultPortionGrams: 100 },
  { id: 'shrimp',           name: 'Shrimp (cooked)',           caloriesPer100g: 99,  proteinPer100g: 24.0, carbsPer100g: 0.2,  fatPer100g: 0.3,  defaultPortionGrams: 100 },
  { id: 'egg_whole',        name: 'Egg (whole)',               caloriesPer100g: 155, proteinPer100g: 13.0, carbsPer100g: 1.1,  fatPer100g: 11.0, defaultPortionGrams: 60  },
  { id: 'egg_white',        name: 'Egg White',                 caloriesPer100g: 52,  proteinPer100g: 11.0, carbsPer100g: 0.7,  fatPer100g: 0.2,  defaultPortionGrams: 100 },
  { id: 'tofu',             name: 'Tofu (firm)',               caloriesPer100g: 76,  proteinPer100g: 8.0,  carbsPer100g: 1.9,  fatPer100g: 4.8,  defaultPortionGrams: 150 },
  { id: 'whey_protein',     name: 'Whey Protein Powder',       caloriesPer100g: 352, proteinPer100g: 75.0, carbsPer100g: 5.0,  fatPer100g: 3.0,  defaultPortionGrams: 30  },
  // Legumes
  { id: 'lentils',          name: 'Lentils (cooked)',          caloriesPer100g: 116, proteinPer100g: 9.0,  carbsPer100g: 20.0, fatPer100g: 0.4,  defaultPortionGrams: 200 },
  { id: 'black_beans',      name: 'Black Beans (cooked)',      caloriesPer100g: 132, proteinPer100g: 9.0,  carbsPer100g: 24.0, fatPer100g: 0.5,  defaultPortionGrams: 200 },
  { id: 'chickpeas',        name: 'Chickpeas (cooked)',        caloriesPer100g: 164, proteinPer100g: 8.9,  carbsPer100g: 27.0, fatPer100g: 2.6,  defaultPortionGrams: 200 },
  // Dairy
  { id: 'milk_whole',       name: 'Whole Milk',                caloriesPer100g: 61,  proteinPer100g: 3.2,  carbsPer100g: 4.8,  fatPer100g: 3.3,  defaultPortionGrams: 250 },
  { id: 'milk_2pct',        name: 'Milk (2%)',                 caloriesPer100g: 50,  proteinPer100g: 3.3,  carbsPer100g: 4.8,  fatPer100g: 2.0,  defaultPortionGrams: 250 },
  { id: 'greek_yogurt',     name: 'Greek Yogurt (plain)',      caloriesPer100g: 59,  proteinPer100g: 10.0, carbsPer100g: 3.6,  fatPer100g: 0.4,  defaultPortionGrams: 200 },
  { id: 'cottage_cheese',   name: 'Cottage Cheese',            caloriesPer100g: 98,  proteinPer100g: 11.0, carbsPer100g: 3.4,  fatPer100g: 4.3,  defaultPortionGrams: 200 },
  { id: 'cheddar',          name: 'Cheddar Cheese',            caloriesPer100g: 403, proteinPer100g: 25.0, carbsPer100g: 1.3,  fatPer100g: 33.0, defaultPortionGrams: 30  },
  { id: 'mozzarella',       name: 'Mozzarella',                caloriesPer100g: 280, proteinPer100g: 28.0, carbsPer100g: 2.2,  fatPer100g: 17.0, defaultPortionGrams: 50  },
  // Fats
  { id: 'avocado',          name: 'Avocado',                   caloriesPer100g: 160, proteinPer100g: 2.0,  carbsPer100g: 9.0,  fatPer100g: 15.0, defaultPortionGrams: 80  },
  { id: 'olive_oil',        name: 'Olive Oil',                 caloriesPer100g: 884, proteinPer100g: 0.0,  carbsPer100g: 0.0,  fatPer100g: 100.0,defaultPortionGrams: 15  },
  { id: 'butter',           name: 'Butter',                    caloriesPer100g: 717, proteinPer100g: 0.9,  carbsPer100g: 0.1,  fatPer100g: 81.0, defaultPortionGrams: 15  },
  { id: 'almonds',          name: 'Almonds',                   caloriesPer100g: 579, proteinPer100g: 21.0, carbsPer100g: 22.0, fatPer100g: 50.0, defaultPortionGrams: 30  },
  { id: 'walnuts',          name: 'Walnuts',                   caloriesPer100g: 654, proteinPer100g: 15.0, carbsPer100g: 14.0, fatPer100g: 65.0, defaultPortionGrams: 30  },
  { id: 'cashews',          name: 'Cashews',                   caloriesPer100g: 553, proteinPer100g: 18.0, carbsPer100g: 30.0, fatPer100g: 44.0, defaultPortionGrams: 30  },
  { id: 'peanut_butter',    name: 'Peanut Butter',             caloriesPer100g: 588, proteinPer100g: 25.0, carbsPer100g: 20.0, fatPer100g: 50.0, defaultPortionGrams: 32  },
  // Fruits
  { id: 'banana',           name: 'Banana',                    caloriesPer100g: 89,  proteinPer100g: 1.1,  carbsPer100g: 23.0, fatPer100g: 0.3,  defaultPortionGrams: 120 },
  { id: 'apple',            name: 'Apple',                     caloriesPer100g: 52,  proteinPer100g: 0.3,  carbsPer100g: 14.0, fatPer100g: 0.2,  defaultPortionGrams: 182 },
  { id: 'orange',           name: 'Orange',                    caloriesPer100g: 47,  proteinPer100g: 0.9,  carbsPer100g: 12.0, fatPer100g: 0.1,  defaultPortionGrams: 131 },
  { id: 'strawberries',     name: 'Strawberries',              caloriesPer100g: 32,  proteinPer100g: 0.7,  carbsPer100g: 7.7,  fatPer100g: 0.3,  defaultPortionGrams: 100 },
  { id: 'blueberries',      name: 'Blueberries',               caloriesPer100g: 57,  proteinPer100g: 0.7,  carbsPer100g: 14.0, fatPer100g: 0.3,  defaultPortionGrams: 100 },
  // Vegetables
  { id: 'broccoli',         name: 'Broccoli (cooked)',         caloriesPer100g: 34,  proteinPer100g: 2.8,  carbsPer100g: 7.0,  fatPer100g: 0.4,  defaultPortionGrams: 150 },
  { id: 'spinach',          name: 'Spinach (raw)',             caloriesPer100g: 23,  proteinPer100g: 2.9,  carbsPer100g: 3.6,  fatPer100g: 0.4,  defaultPortionGrams: 100 },
  { id: 'carrot',           name: 'Carrot (raw)',              caloriesPer100g: 41,  proteinPer100g: 0.9,  carbsPer100g: 10.0, fatPer100g: 0.2,  defaultPortionGrams: 100 },
  { id: 'tomato',           name: 'Tomato (raw)',              caloriesPer100g: 18,  proteinPer100g: 0.9,  carbsPer100g: 3.9,  fatPer100g: 0.2,  defaultPortionGrams: 150 },
  { id: 'cucumber',         name: 'Cucumber (raw)',            caloriesPer100g: 15,  proteinPer100g: 0.6,  carbsPer100g: 3.6,  fatPer100g: 0.1,  defaultPortionGrams: 150 },
  { id: 'bell_pepper',      name: 'Bell Pepper (raw)',         caloriesPer100g: 31,  proteinPer100g: 1.0,  carbsPer100g: 7.0,  fatPer100g: 0.3,  defaultPortionGrams: 150 },
]
```

- [ ] **Step 4: Create search.ts**

```ts
// src/lib/foods/search.ts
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
```

- [ ] **Step 5: Run tests — expect all PASS**

```bash
npx jest src/lib/foods/search.test.ts --no-coverage
```

Expected: 6 tests passing.

- [ ] **Step 6: Run all tests**

```bash
npx jest --no-coverage
```

Expected: 35 tests passing (29 + 6 food search).

- [ ] **Step 7: Commit**

```bash
git add src/lib/foods/ src/lib/db/meal-queries.ts src/lib/db/meal-queries.test.ts src/lib/storage/water.ts src/lib/storage/water.test.ts
git commit -m "feat: bundled food database + search (TDD)"
```

---

## Task 3: Shared UI Components (MacroProgressBar + MealSection)

**Files:**
- Create: `src/components/MacroProgressBar.tsx`
- Create: `src/components/MealSection.tsx`

- [ ] **Step 1: Create MacroProgressBar component**

```tsx
// src/components/MacroProgressBar.tsx
import { StyleSheet, Text, View } from 'react-native'

type Props = {
  label: string
  current: number
  target: number
  unit?: string
  color: string
}

export function MacroProgressBar({ label, current, target, unit = 'g', color }: Props) {
  const pct = target > 0 ? Math.min(current / target, 1) : 0
  const remaining = Math.max(0, target - current)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          <Text style={[styles.current, { color }]}>{current}{unit}</Text>
          <Text style={styles.target}> / {target}{unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.remaining}>{remaining}{unit} remaining</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container:  { marginBottom: 12 },
  header:     { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label:      { fontSize: 13, fontFamily: 'Roboto_500Medium', color: '#555' },
  values:     { fontSize: 12 },
  current:    { fontFamily: 'Roboto_700Bold', fontSize: 13 },
  target:     { fontFamily: 'Roboto_400Regular', color: '#aaa' },
  track:      { height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden' },
  fill:       { height: '100%', borderRadius: 3 },
  remaining:  { fontSize: 10, color: '#bbb', fontFamily: 'Roboto_400Regular', marginTop: 3 },
})
```

- [ ] **Step 2: Create MealSection component**

```tsx
// src/components/MealSection.tsx
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Colors } from '@/constants/theme'
import type { MealEntry } from '@/lib/db/meal-queries'

type Props = {
  title: string
  emoji: string
  meals: MealEntry[]
  onDelete?: (id: number) => void
  onAddPress?: () => void
}

export function MealSection({ title, emoji, meals, onDelete, onAddPress }: Props) {
  const total = meals.reduce((sum, m) => sum + m.calories, 0)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{emoji} {title}</Text>
        {total > 0 && <Text style={styles.total}>{Math.round(total)} kcal</Text>}
      </View>
      {meals.map((meal) => (
        <View key={meal.id} style={styles.mealRow}>
          <View style={styles.mealInfo}>
            <Text style={styles.mealName}>{meal.foodName}</Text>
            <Text style={styles.mealMeta}>{meal.portionGrams}g · {Math.round(meal.proteinG)}g P · {Math.round(meal.carbsG)}g C · {Math.round(meal.fatG)}g F</Text>
          </View>
          <View style={styles.mealRight}>
            <Text style={styles.mealKcal}>{Math.round(meal.calories)}</Text>
            {onDelete && (
              <TouchableOpacity onPress={() => onDelete(meal.id!)} style={styles.deleteBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.deleteText}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ))}
      <TouchableOpacity style={styles.addRow} onPress={onAddPress} activeOpacity={0.7}>
        <Text style={styles.addText}>+ Add food</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container:  { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title:      { fontSize: 14, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  total:      { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.brandLight },
  mealRow:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 7, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#f5f5f5' },
  mealInfo:   { flex: 1 },
  mealName:   { fontSize: 13, fontFamily: 'Roboto_500Medium', color: Colors.textPrimary },
  mealMeta:   { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  mealRight:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mealKcal:   { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.brandLight },
  deleteBtn:  { padding: 2 },
  deleteText: { fontSize: 18, color: '#ccc', lineHeight: 20 },
  addRow:     { paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#f5f5f5', marginTop: 2 },
  addText:    { fontSize: 13, fontFamily: 'Roboto_500Medium', color: Colors.brandLight },
})
```

- [ ] **Step 3: Run tests — confirm 35 still passing**

```bash
npx jest --no-coverage
```

- [ ] **Step 4: Commit**

```bash
git add src/components/MacroProgressBar.tsx src/components/MealSection.tsx
git commit -m "feat: MacroProgressBar and MealSection shared components"
```

---

## Task 4: Home Screen Dashboard

**Files:**
- Modify: `src/app/(tabs)/index.tsx`

- [ ] **Step 1: Replace Home placeholder with full dashboard**

```tsx
// src/app/(tabs)/index.tsx
import { useFocusEffect, router } from 'expo-router'
import { useCallback, useState } from 'react'
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { GreenHeader } from '@/components/GreenHeader'
import { Card } from '@/components/Card'
import { MacroProgressBar } from '@/components/MacroProgressBar'
import { MealSection } from '@/components/MealSection'
import { getMealsByDate, sumNutrients, deleteMealEntry } from '@/lib/db/meal-queries'
import type { MealEntry } from '@/lib/db/meal-queries'
import { getUserTargets } from '@/lib/storage/user'
import { getLifestyle } from '@/lib/storage/lifestyle'
import { getWaterCount, incrementWater, decrementWater } from '@/lib/storage/water'
import { Colors } from '@/constants/theme'

const MEAL_SECTIONS = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🌅' },
  { key: 'lunch',     label: 'Lunch',     emoji: '☀️' },
  { key: 'dinner',    label: 'Dinner',    emoji: '🌙' },
  { key: 'snack',     label: 'Snacks',    emoji: '🍎' },
] as const

function todayStr(): string {
  return new Date().toISOString().split('T')[0]!
}

function greetingText(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function fastingStatus(ifWindowHours: number | null): { label: string; done: boolean } {
  if (!ifWindowHours) return { label: 'Off', done: false }
  // Simple: if current time is after noon + window completion, mark done
  const hour = new Date().getHours()
  const eatingWindowStart = 12  // noon by default
  const fastingEnd = eatingWindowStart + (24 - ifWindowHours)
  const currentHourInFast = hour < eatingWindowStart ? hour + 24 : hour
  const hoursIntoFast = Math.max(0, currentHourInFast - fastingEnd)
  if (hoursIntoFast >= ifWindowHours) return { label: `${ifWindowHours}h ✓`, done: true }
  return { label: `${hoursIntoFast}h / ${ifWindowHours}h`, done: false }
}

export default function HomeScreen() {
  const today = todayStr()
  const targets = getUserTargets()
  const lifestyle = getLifestyle()

  const [meals, setMeals] = useState<MealEntry[]>([])
  const [waterCount, setWaterCount] = useState(getWaterCount(today))

  useFocusEffect(useCallback(() => {
    getMealsByDate(today).then(setMeals)
    setWaterCount(getWaterCount(today))
  }, [today]))

  const totals = sumNutrients(meals)
  const calorieTarget = targets?.calories ?? 2000
  const proteinTarget = targets?.proteinG ?? 150
  const carbsTarget   = targets?.carbsG ?? 200
  const fatTarget     = targets?.fatG ?? 65
  const waterTarget   = lifestyle?.waterTargetGlasses ?? 8
  const fasting       = fastingStatus(lifestyle?.ifWindowHours ?? null)

  const mealsByType = MEAL_SECTIONS.map(s => ({
    ...s,
    meals: meals.filter(m => m.mealType === s.key),
  }))

  async function handleDelete(id: number) {
    await deleteMealEntry(id)
    getMealsByDate(today).then(setMeals)
  }

  function handleWaterInc() {
    setWaterCount(incrementWater(today))
  }

  function handleWaterDec() {
    setWaterCount(decrementWater(today))
  }

  function handleAddFood(mealType: string) {
    router.push('/log')
  }

  const caloriePct = calorieTarget > 0 ? Math.min(totals.calories / calorieTarget, 1) : 0

  return (
    <View style={styles.container}>
      <GreenHeader extraBottomPad={8}>
        <Text style={styles.greeting}>{greetingText()} 👋</Text>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.calorieNum}>{Math.round(totals.calories)}</Text>
            <Text style={styles.calorieOf}>of {calorieTarget} kcal</Text>
          </View>
          <View style={styles.remainingBox}>
            <Text style={styles.remainingNum}>{Math.max(0, calorieTarget - Math.round(totals.calories))}</Text>
            <Text style={styles.remainingLabel}>remaining</Text>
          </View>
        </View>
        {/* Calorie progress bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${caloriePct * 100}%` }]} />
        </View>
      </GreenHeader>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Macros card */}
        <Card style={styles.macrosCard}>
          <MacroProgressBar label="Protein" current={Math.round(totals.proteinG)} target={proteinTarget} color={Colors.protein} />
          <MacroProgressBar label="Carbs"   current={Math.round(totals.carbsG)}   target={carbsTarget}   color={Colors.carbs} />
          <MacroProgressBar label="Fat"     current={Math.round(totals.fatG)}     target={fatTarget}     color={Colors.fat} />
        </Card>

        {/* Water + Fasting row */}
        <View style={styles.row}>
          <Card style={styles.halfCard}>
            <Text style={styles.trackerLabel}>💧 Water</Text>
            <View style={styles.trackerRow}>
              <TouchableOpacity onPress={handleWaterDec} style={styles.trackerBtn}><Text style={styles.trackerBtnText}>−</Text></TouchableOpacity>
              <Text style={styles.trackerValue}>{waterCount}<Text style={styles.trackerUnit}> / {waterTarget}</Text></Text>
              <TouchableOpacity onPress={handleWaterInc} style={styles.trackerBtn}><Text style={styles.trackerBtnText}>+</Text></TouchableOpacity>
            </View>
            <View style={styles.waterBarTrack}>
              <View style={[styles.waterBarFill, { width: `${Math.min(waterCount / waterTarget, 1) * 100}%` }]} />
            </View>
          </Card>

          <Card style={styles.halfCard}>
            <Text style={styles.trackerLabel}>⏱ Fasting</Text>
            <Text style={[styles.fastingValue, fasting.done && styles.fastingDone]}>{fasting.label}</Text>
            {lifestyle?.ifWindowHours && (
              <Text style={styles.fastingWindow}>{lifestyle.ifWindowHours}:8 window</Text>
            )}
          </Card>
        </View>

        {/* Broco insight */}
        <Card style={styles.brocoCard}>
          <View style={styles.brocoRow}>
            <Text style={styles.brocoEmoji}>🥦</Text>
            <View style={styles.brocoText}>
              <Text style={styles.brocoLabel}>Broco says</Text>
              <Text style={styles.brocoMsg}>
                {totals.calories === 0
                  ? "Start logging your meals to track your progress today!"
                  : `You've had ${Math.round(totals.calories)} kcal so far. ${
                      totals.proteinG < proteinTarget * 0.5
                        ? `Protein is low — ${Math.round(proteinTarget - totals.proteinG)}g to go!`
                        : "Keep it up!"
                    }`
                }
              </Text>
            </View>
          </View>
        </Card>

        {/* Meal sections */}
        <Text style={styles.sectionTitle}>Today's Meals</Text>
        {mealsByType.map(s => (
          <MealSection
            key={s.key}
            title={s.label}
            emoji={s.emoji}
            meals={s.meals}
            onDelete={handleDelete}
            onAddPress={() => handleAddFood(s.key)}
          />
        ))}

      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: Colors.pageBg },
  scroll:         { flex: 1 },
  content:        { padding: 14, paddingBottom: 32 },
  greeting:       { fontSize: 13, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.75)', marginBottom: 4 },
  headerRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 },
  calorieNum:     { fontSize: 36, fontFamily: 'Roboto_700Bold', color: '#fff' },
  calorieOf:      { fontSize: 12, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.65)' },
  remainingBox:   { alignItems: 'flex-end' },
  remainingNum:   { fontSize: 20, fontFamily: 'Roboto_700Bold', color: 'rgba(255,255,255,0.9)' },
  remainingLabel: { fontSize: 11, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.55)' },
  progressTrack:  { height: 5, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' },
  progressFill:   { height: '100%', backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 3 },
  macrosCard:     { marginBottom: 10 },
  row:            { flexDirection: 'row', gap: 10, marginBottom: 10 },
  halfCard:       { flex: 1 },
  trackerLabel:   { fontSize: 11, fontFamily: 'Roboto_700Bold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  trackerRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trackerBtn:     { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.brandPale, alignItems: 'center', justifyContent: 'center' },
  trackerBtnText: { fontSize: 18, color: Colors.brandLight, fontFamily: 'Roboto_700Bold', lineHeight: 22 },
  trackerValue:   { fontSize: 18, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  trackerUnit:    { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textMuted },
  waterBarTrack:  { height: 3, backgroundColor: '#f0f0f0', borderRadius: 2, marginTop: 8, overflow: 'hidden' },
  waterBarFill:   { height: '100%', backgroundColor: Colors.water, borderRadius: 2 },
  fastingValue:   { fontSize: 18, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  fastingDone:    { color: Colors.brandLight },
  fastingWindow:  { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 4 },
  brocoCard:      { marginBottom: 10 },
  brocoRow:       { flexDirection: 'row', gap: 10 },
  brocoEmoji:     { fontSize: 28 },
  brocoText:      { flex: 1 },
  brocoLabel:     { fontSize: 10, fontFamily: 'Roboto_700Bold', color: Colors.brandLight, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 3 },
  brocoMsg:       { fontSize: 13, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary, lineHeight: 19 },
  sectionTitle:   { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8, marginTop: 4 },
})
```

- [ ] **Step 2: Run tests — confirm no regressions**

```bash
npx jest --no-coverage
```

Expected: 35 tests passing.

- [ ] **Step 3: Commit**

```bash
git add src/app/(tabs)/index.tsx
git commit -m "feat: full home dashboard with macros, meals, water, fasting, Broco insight"
```

---

## Task 5: Log Screen + Food Confirm Flow

**Files:**
- Modify: `src/app/(tabs)/log.tsx`

- [ ] **Step 1: Install expo-camera**

```bash
npx expo install expo-camera
```

- [ ] **Step 2: Replace Log placeholder with full 3-tab screen**

```tsx
// src/app/(tabs)/log.tsx
import { CameraView, useCameraPermissions } from 'expo-camera'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GreenHeader } from '@/components/GreenHeader'
import { Card } from '@/components/Card'
import { searchFoods, calcNutrition } from '@/lib/foods/search'
import type { FoodItem } from '@/lib/foods/common-foods'
import { logMeal } from '@/lib/db/meal-queries'
import { Colors } from '@/constants/theme'
import type { MealType } from '@/lib/db/schema'

type Tab = 'camera' | 'search' | 'barcode'

const MEAL_TYPES: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch',     label: 'Lunch' },
  { key: 'dinner',    label: 'Dinner' },
  { key: 'snack',     label: 'Snack' },
]

function todayStr() {
  return new Date().toISOString().split('T')[0]!
}

function defaultMealType(): MealType {
  const h = new Date().getHours()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 20) return 'dinner'
  return 'snack'
}

// ─── Confirm Card ────────────────────────────────────────────────────────────
type ConfirmCardProps = {
  food: FoodItem
  onCancel: () => void
  onConfirm: (mealType: MealType, portionGrams: number) => void
}

function ConfirmCard({ food, onCancel, onConfirm }: ConfirmCardProps) {
  const [portionGrams, setPortionGrams] = useState(food.defaultPortionGrams.toString())
  const [mealType, setMealType] = useState<MealType>(defaultMealType())
  const portion = parseFloat(portionGrams) || food.defaultPortionGrams
  const nutrients = calcNutrition(food, portion)

  return (
    <View style={confirmStyles.overlay}>
      <Card style={confirmStyles.card}>
        <Text style={confirmStyles.foodName}>{food.name}</Text>
        <Text style={confirmStyles.per100g}>per 100g: {food.caloriesPer100g} kcal · {food.proteinPer100g}g P · {food.carbsPer100g}g C · {food.fatPer100g}g F</Text>

        {/* Portion input */}
        <Text style={confirmStyles.label}>Portion size (grams)</Text>
        <TextInput
          style={confirmStyles.portionInput}
          value={portionGrams}
          onChangeText={setPortionGrams}
          keyboardType="decimal-pad"
          selectTextOnFocus
        />

        {/* Calculated nutrition */}
        <View style={confirmStyles.nutriRow}>
          <View style={confirmStyles.nutriCell}><Text style={[confirmStyles.nutriVal, { color: Colors.protein }]}>{nutrients.proteinG}g</Text><Text style={confirmStyles.nutriLbl}>Protein</Text></View>
          <View style={confirmStyles.nutriCell}><Text style={[confirmStyles.nutriVal, { color: Colors.carbs }]}>{nutrients.carbsG}g</Text><Text style={confirmStyles.nutriLbl}>Carbs</Text></View>
          <View style={confirmStyles.nutriCell}><Text style={[confirmStyles.nutriVal, { color: Colors.fat }]}>{nutrients.fatG}g</Text><Text style={confirmStyles.nutriLbl}>Fat</Text></View>
          <View style={confirmStyles.nutriCell}><Text style={confirmStyles.nutriKcal}>{nutrients.calories}</Text><Text style={confirmStyles.nutriLbl}>kcal</Text></View>
        </View>

        {/* Meal type */}
        <Text style={confirmStyles.label}>Meal type</Text>
        <View style={confirmStyles.mealTypeRow}>
          {MEAL_TYPES.map(mt => (
            <TouchableOpacity
              key={mt.key}
              style={[confirmStyles.mealChip, mealType === mt.key && confirmStyles.mealChipSelected]}
              onPress={() => setMealType(mt.key)}
            >
              <Text style={[confirmStyles.mealChipText, mealType === mt.key && confirmStyles.mealChipTextSelected]}>
                {mt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Buttons */}
        <View style={confirmStyles.btnRow}>
          <TouchableOpacity style={confirmStyles.cancelBtn} onPress={onCancel}><Text style={confirmStyles.cancelText}>Cancel</Text></TouchableOpacity>
          <TouchableOpacity style={confirmStyles.addBtn} onPress={() => onConfirm(mealType, portion)}><Text style={confirmStyles.addText}>Add to Log</Text></TouchableOpacity>
        </View>
      </Card>
    </View>
  )
}

const confirmStyles = StyleSheet.create({
  overlay:          { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.4)', padding: 16, zIndex: 100 },
  card:             {},
  foodName:         { fontSize: 17, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary, marginBottom: 2 },
  per100g:          { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginBottom: 12 },
  label:            { fontSize: 12, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary, marginBottom: 6 },
  portionInput:     { backgroundColor: Colors.pageBg, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', paddingHorizontal: 12, paddingVertical: 10, fontSize: 18, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary, marginBottom: 12, width: 120 },
  nutriRow:         { flexDirection: 'row', gap: 8, marginBottom: 14 },
  nutriCell:        { flex: 1, backgroundColor: Colors.pageBg, borderRadius: 8, padding: 8, alignItems: 'center' },
  nutriVal:         { fontSize: 15, fontFamily: 'Roboto_700Bold' },
  nutriKcal:        { fontSize: 15, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  nutriLbl:         { fontSize: 10, color: Colors.textMuted, fontFamily: 'Roboto_400Regular', marginTop: 2 },
  mealTypeRow:      { flexDirection: 'row', gap: 6, marginBottom: 14, flexWrap: 'wrap' },
  mealChip:         { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1.5, borderColor: '#ddd' },
  mealChipSelected: { borderColor: Colors.brandLight, backgroundColor: Colors.brandPale },
  mealChipText:     { fontSize: 12, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary },
  mealChipTextSelected: { color: Colors.brandLight },
  btnRow:           { flexDirection: 'row', gap: 10 },
  cancelBtn:        { flex: 1, paddingVertical: 12, borderRadius: 10, backgroundColor: Colors.pageBg, alignItems: 'center' },
  cancelText:       { fontSize: 15, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary },
  addBtn:           { flex: 2, paddingVertical: 12, borderRadius: 10, backgroundColor: Colors.brandLight, alignItems: 'center' },
  addText:          { fontSize: 15, fontFamily: 'Roboto_700Bold', color: '#fff' },
})

// ─── Camera Tab ──────────────────────────────────────────────────────────────
function CameraTab({ onFoodSelected }: { onFoodSelected: (food: FoodItem) => void }) {
  const [permission, requestPermission] = useCameraPermissions()

  if (!permission) return <View style={styles.tabContent} />

  if (!permission.granted) {
    return (
      <View style={[styles.tabContent, styles.centered]}>
        <Text style={styles.permissionText}>Camera permission is needed to identify food.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.tabContent}>
      <CameraView style={styles.camera} facing="back">
        {/* Corner brackets */}
        <View style={styles.bracketTL} /><View style={styles.bracketTR} />
        <View style={styles.bracketBL} /><View style={styles.bracketBR} />
      </CameraView>
      <View style={styles.aiHint}>
        <Text style={styles.aiHintText}>🥦 Food AI coming soon</Text>
        <Text style={styles.aiHintSub}>Use Search or Barcode to log food now</Text>
      </View>
    </View>
  )
}

// ─── Search Tab ──────────────────────────────────────────────────────────────
function SearchTab({ onFoodSelected }: { onFoodSelected: (food: FoodItem) => void }) {
  const [query, setQuery] = useState('')
  const results = searchFoods(query)

  return (
    <KeyboardAvoidingView style={styles.tabContent} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search foods..."
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={setQuery}
          autoFocus={false}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
      {query.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>Type to search 50+ common foods</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>No results for "{query}"</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.resultRow} onPress={() => onFoodSelected(item)}>
              <View style={styles.resultInfo}>
                <Text style={styles.resultName}>{item.name}</Text>
                <Text style={styles.resultMeta}>per 100g · {item.proteinPer100g}g P · {item.carbsPer100g}g C · {item.fatPer100g}g F</Text>
              </View>
              <Text style={styles.resultKcal}>{item.caloriesPer100g} kcal</Text>
            </TouchableOpacity>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </KeyboardAvoidingView>
  )
}

// ─── Barcode Tab ─────────────────────────────────────────────────────────────
const OFFBase = 'https://world.openfoodfacts.org/api/v0/product'

import { storage } from '@/lib/storage/index'

function barcodeCacheKey(barcode: string) { return `barcode_${barcode}` }

async function lookupBarcode(barcode: string): Promise<FoodItem | null> {
  const cached = storage.getString(barcodeCacheKey(barcode))
  if (cached) return JSON.parse(cached) as FoodItem

  try {
    const res = await fetch(`${OFFBase}/${barcode}.json`)
    const data = await res.json() as { status: number; product?: { product_name?: string; nutriments?: Record<string, number> } }
    if (data.status !== 1 || !data.product) return null
    const p = data.product
    const n = p.nutriments ?? {}
    const food: FoodItem = {
      id:               `barcode_${barcode}`,
      name:             p.product_name ?? `Product ${barcode}`,
      caloriesPer100g:  n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0,
      proteinPer100g:   n['proteins_100g'] ?? n['proteins'] ?? 0,
      carbsPer100g:     n['carbohydrates_100g'] ?? n['carbohydrates'] ?? 0,
      fatPer100g:       n['fat_100g'] ?? n['fat'] ?? 0,
      defaultPortionGrams: 100,
    }
    storage.set(barcodeCacheKey(barcode), JSON.stringify(food))
    return food
  } catch {
    return null
  }
}

function BarcodeTab({ onFoodSelected }: { onFoodSelected: (food: FoodItem) => void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const [scanning, setScanning] = useState(true)
  const [loading, setLoading] = useState(false)
  const lastBarcode = useRef('')

  if (!permission) return <View style={styles.tabContent} />

  if (!permission.granted) {
    return (
      <View style={[styles.tabContent, styles.centered]}>
        <Text style={styles.permissionText}>Camera permission needed for barcode scanning.</Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    )
  }

  async function handleBarcode({ data }: { data: string }) {
    if (!scanning || loading || data === lastBarcode.current) return
    lastBarcode.current = data
    setScanning(false)
    setLoading(true)
    const food = await lookupBarcode(data)
    setLoading(false)
    if (food) {
      onFoodSelected(food)
    } else {
      Alert.alert('Not found', `No product found for barcode ${data}. Try searching manually.`, [
        { text: 'OK', onPress: () => { setScanning(true); lastBarcode.current = '' } },
      ])
    }
  }

  return (
    <View style={styles.tabContent}>
      {loading ? (
        <View style={[styles.tabContent, styles.centered]}>
          <ActivityIndicator size="large" color={Colors.brandLight} />
          <Text style={styles.loadingText}>Looking up barcode...</Text>
        </View>
      ) : (
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={scanning ? handleBarcode : undefined}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
        >
          <View style={styles.bracketTL} /><View style={styles.bracketTR} />
          <View style={styles.bracketBL} /><View style={styles.bracketBR} />
          <View style={styles.barcodeHint}>
            <Text style={styles.barcodeHintText}>Point at a barcode</Text>
          </View>
        </CameraView>
      )}
    </View>
  )
}

// ─── Main Log Screen ─────────────────────────────────────────────────────────
export default function LogScreen() {
  const insets = useSafeAreaInsets()
  const [activeTab, setActiveTab] = useState<Tab>('search')
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null)

  async function handleConfirm(mealType: MealType, portionGrams: number) {
    if (!selectedFood) return
    const nutrients = calcNutrition(selectedFood, portionGrams)
    await logMeal({
      loggedDate:   todayStr(),
      mealType,
      foodName:     selectedFood.name,
      calories:     nutrients.calories,
      proteinG:     nutrients.proteinG,
      carbsG:       nutrients.carbsG,
      fatG:         nutrients.fatG,
      portionGrams,
    })
    setSelectedFood(null)
    router.back()
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'camera',  label: '📷 Camera' },
    { key: 'search',  label: '🔍 Search' },
    { key: 'barcode', label: '📊 Barcode' },
  ]

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <GreenHeader>
        <Text style={styles.screenTitle}>Add Food</Text>
        <View style={styles.tabs}>
          {TABS.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, activeTab === t.key && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.tabText, activeTab === t.key && styles.tabTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </GreenHeader>

      <View style={styles.body}>
        {activeTab === 'camera'  && <CameraTab  onFoodSelected={setSelectedFood} />}
        {activeTab === 'search'  && <SearchTab  onFoodSelected={setSelectedFood} />}
        {activeTab === 'barcode' && <BarcodeTab onFoodSelected={setSelectedFood} />}
      </View>

      {selectedFood && (
        <ConfirmCard
          food={selectedFood}
          onCancel={() => setSelectedFood(null)}
          onConfirm={handleConfirm}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: Colors.pageBg },
  screenTitle:      { fontSize: 20, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 12 },
  tabs:             { flexDirection: 'row', gap: 6 },
  tab:              { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)' },
  tabActive:        { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabText:          { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.7)' },
  tabTextActive:    { color: '#fff', fontFamily: 'Roboto_700Bold' },
  body:             { flex: 1 },
  tabContent:       { flex: 1 },
  centered:         { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  camera:           { flex: 1 },
  bracketTL:        { position: 'absolute', top: 32, left: 32, width: 24, height: 24, borderTopWidth: 3, borderLeftWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketTR:        { position: 'absolute', top: 32, right: 32, width: 24, height: 24, borderTopWidth: 3, borderRightWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketBL:        { position: 'absolute', bottom: 80, left: 32, width: 24, height: 24, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketBR:        { position: 'absolute', bottom: 80, right: 32, width: 24, height: 24, borderBottomWidth: 3, borderRightWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  aiHint:           { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', padding: 20, alignItems: 'center' },
  aiHintText:       { fontSize: 16, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 4 },
  aiHintSub:        { fontSize: 13, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.7)' },
  searchBar:        { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, margin: 14, paddingHorizontal: 12, paddingVertical: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
  searchIcon:       { fontSize: 16, marginRight: 8 },
  searchInput:      { flex: 1, fontSize: 16, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary },
  clearText:        { fontSize: 14, color: Colors.textMuted, padding: 4 },
  emptyText:        { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, textAlign: 'center' },
  resultRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  resultInfo:       { flex: 1 },
  resultName:       { fontSize: 14, fontFamily: 'Roboto_500Medium', color: Colors.textPrimary },
  resultMeta:       { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  resultKcal:       { fontSize: 14, fontFamily: 'Roboto_700Bold', color: Colors.brandLight },
  separator:        { height: StyleSheet.hairlineWidth, backgroundColor: '#f0f0f0', marginHorizontal: 14 },
  permissionText:   { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  permissionBtn:    { backgroundColor: Colors.brandLight, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  permissionBtnText:{ fontSize: 15, fontFamily: 'Roboto_700Bold', color: '#fff' },
  loadingText:      { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, marginTop: 12 },
  barcodeHint:      { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center' },
  barcodeHintText:  { fontSize: 14, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.85)', backgroundColor: 'rgba(0,0,0,0.4)', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20 },
})
```

- [ ] **Step 3: Run tests — confirm 35 still passing**

```bash
npx jest --no-coverage
```

- [ ] **Step 4: Commit**

```bash
git add src/app/(tabs)/log.tsx
git commit -m "feat: log screen with Camera/Search/Barcode tabs, confirm card, food logging"
```

---

## Plan 3 Complete

After all 5 tasks:
- ✅ Drizzle meal queries (insert, select by date, delete, sumNutrients)
- ✅ Water tracker with date-aware MMKV helpers
- ✅ 50 bundled common foods + searchFoods() helper
- ✅ MacroProgressBar + MealSection shared components
- ✅ Home dashboard: calorie bar, macro progress, water, fasting, Broco insight, today's meals
- ✅ Log screen: Camera (stub) / Search (fully functional) / Barcode (Open Food Facts API)
- ✅ Food confirm card with portion editor and meal type selector
- ✅ 35 tests passing

**Next:** Plan 4 — AI Coach (Qwen2.5-3B download + llama.rn, Coach screen chat UI, context-aware system prompt)
