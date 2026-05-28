export type Gender = 'male' | 'female'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active'
export type GoalType = 'lose' | 'maintain' | 'gain'

export type MacroTargets = {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary:   1.2,
  light:       1.375,
  moderate:    1.55,
  very_active: 1.725,
}

const MACRO_SPLITS: Record<GoalType, { protein: number; carbs: number; fat: number }> = {
  lose:     { protein: 0.35, carbs: 0.35, fat: 0.30 },
  maintain: { protein: 0.30, carbs: 0.40, fat: 0.30 },
  gain:     { protein: 0.35, carbs: 0.45, fat: 0.20 },
}

const MIN_CALORIES = 1200

/** Mifflin-St Jeor BMR formula */
export function calculateBMR(
  weightKg: number,
  heightCm: number,
  ageYears: number,
  gender: Gender,
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * ageYears
  return gender === 'male' ? base + 5 : base - 161
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel])
}

export function calculateCalorieTarget(tdee: number, goal: GoalType): number {
  if (goal === 'lose') return Math.max(tdee - 500, MIN_CALORIES)
  if (goal === 'gain') return tdee + 300
  return tdee
}

export function calculateMacros(calories: number, goal: GoalType): MacroTargets {
  const split = MACRO_SPLITS[goal]
  return {
    calories,
    proteinG: Math.round((calories * split.protein) / 4),
    carbsG:   Math.round((calories * split.carbs) / 4),
    fatG:     Math.round((calories * split.fat) / 9),
  }
}
