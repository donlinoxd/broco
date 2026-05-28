# Broco — Plan 1 of 5: Foundation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish the complete project foundation — dev tooling, extended design tokens, TDEE calculator, MMKV + WatermelonDB data layer, 5-tab navigation shell, and shared UI components — so all feature plans (Onboarding, Food Logging, AI Coach, Insights) can build on top without re-doing any plumbing.

**Architecture:** Expo Router file-based routing with `src/app/(tabs)/` for the 5-tab shell. WatermelonDB (SQLite) stores structured records (meals, weight entries). MMKV stores settings, user profile, and streaks. All business logic (TDEE, storage helpers) is unit-tested with Jest before the UI is built.

**Tech Stack:** Expo 56, expo-router, NativeWind v4, WatermelonDB, react-native-mmkv, expo-linear-gradient, Jest, jest-expo, @testing-library/react-native

> ⚠️ **Development Build Required:** `react-native-mmkv` and `@nozbe/watermelondb` use JSI/native modules and do NOT work in Expo Go. After Task 1, run `npx expo run:android` to build a development client. All subsequent testing is done on the dev build or Android emulator.

---

## File Map

```
src/
  app/
    _layout.tsx                   MODIFY — add DatabaseProvider, keep font/splash setup
    (tabs)/
      _layout.tsx                 CREATE — 5-tab navigator with FAB tab button
      index.tsx                   CREATE — Home placeholder
      log.tsx                     CREATE — Log placeholder
      insights.tsx                CREATE — Insights placeholder
      coach.tsx                   CREATE — Coach placeholder
      profile.tsx                 CREATE — Profile placeholder
  lib/
    db/
      schema.ts                   CREATE — WatermelonDB schema (meal_entries, weight_entries)
      index.ts                    CREATE — DB singleton (SQLiteAdapter + Database)
      models/
        MealEntry.ts              CREATE — WatermelonDB Model subclass
        WeightEntry.ts            CREATE — WatermelonDB Model subclass
    storage/
      keys.ts                     CREATE — MMKV key constants
      index.ts                    CREATE — MMKV singleton
      user.ts                     CREATE — typed getters/setters for user profile + targets
    utils/
      tdee.ts                     CREATE — TDEE + macro calculations (pure functions)
      tdee.test.ts                CREATE — Jest unit tests for tdee.ts
  components/
    GreenHeader.tsx               CREATE — LinearGradient header shell
    Card.tsx                      CREATE — white rounded card with shadow
  constants/
    theme.ts                      MODIFY — add page bg, macro accent colors
tailwind.config.js                MODIFY — add page, protein, carbs, fat, water color tokens
babel.config.js                   MODIFY — add WatermelonDB babel plugin
jest.config.js                    CREATE — jest-expo preset + transform ignore pattern
```

---

## Task 1: Dev Dependencies + Testing Setup

**Files:**
- Create: `jest.config.js`
- Modify: `babel.config.js`
- Create: `src/lib/utils/tdee.test.ts` (smoke test only for now)

- [ ] **Step 1: Install testing dependencies**

```bash
npx expo install jest-expo
npm install --save-dev @testing-library/react-native @testing-library/jest-native @types/jest
```

- [ ] **Step 2: Install native module dependencies**

```bash
npx expo install react-native-mmkv expo-linear-gradient
npm install @nozbe/watermelondb
```

- [ ] **Step 3: Create jest.config.js**

```js
// jest.config.js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['@testing-library/jest-native/extend-expect'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/(?!.*config-plugin)|@expo-google-fonts|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|nativewind|tailwindcss)',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
}
```

- [ ] **Step 4: Add WatermelonDB babel plugin to babel.config.js**

```js
// babel.config.js
module.exports = function (api) {
    api.cache(true)
    return {
        presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
        plugins: ['@nozbe/watermelondb/babel/plugin'],
    }
}
```

- [ ] **Step 5: Write a smoke test to verify Jest is working**

```ts
// src/lib/utils/smoke.test.ts
describe('jest setup', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 6: Run smoke test — expect PASS**

```bash
npx jest src/lib/utils/smoke.test.ts --no-coverage
```

Expected output:
```
PASS src/lib/utils/smoke.test.ts
  jest setup
    ✓ runs
```

- [ ] **Step 7: Commit**

```bash
git add jest.config.js babel.config.js package.json package-lock.json src/lib/utils/smoke.test.ts
git commit -m "chore: add Jest, testing-library, WatermelonDB, mmkv, linear-gradient"
```

---

## Task 2: Extend Design Tokens

**Files:**
- Modify: `tailwind.config.js`
- Modify: `src/constants/theme.ts`

- [ ] **Step 1: Update tailwind.config.js — add Broco design tokens**

Replace the existing file content:

```js
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{js,jsx,ts,tsx}'],
    presets: [require('nativewind/preset')],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Roboto_400Regular'],
                medium: ['Roboto_500Medium'],
                bold: ['Roboto_700Bold'],
            },
            colors: {
                broccoli: {
                    50:  '#F5FAF4',
                    100: '#E4F0E1',
                    200: '#CEEAC9',
                    300: '#A8D4A0',
                    400: '#6AAF58',
                    500: '#3B6E2E',
                    600: '#2E5624',
                    700: '#243F20',
                    800: '#1A3317',
                    900: '#0E1F0C',
                },
                // Page background
                page: '#F4F4F4',
                // Macro accent colors
                protein: '#FF7043',
                carbs:   '#F9A825',
                fat:     '#00ACC1',
                water:   '#00ACC1',
            },
        },
    },
    plugins: [],
}
```

- [ ] **Step 2: Update src/constants/theme.ts — add design spec constants**

```ts
// src/constants/theme.ts
import { Platform } from 'react-native'

export const Colors = {
    // Brand greens (gradient header: dark → DEFAULT)
    brandDark:    '#243F20',   // broccoli-700 — gradient start
    brandDefault: '#2E5624',   // broccoli-600 — gradient end
    brandLight:   '#3B6E2E',   // broccoli-500 — primary action
    brandPale:    '#E4F0E1',   // broccoli-100 — tinted backgrounds

    // Page
    pageBg:       '#F4F4F4',   // light grey page background
    cardBg:       '#FFFFFF',   // white card background

    // Text
    textPrimary:   '#1A2E18',
    textSecondary: '#4A7040',
    textMuted:     '#999999',

    // Macro accents
    protein: '#FF7043',
    carbs:   '#F9A825',
    fat:     '#00ACC1',
    water:   '#00ACC1',
} as const

export const Fonts = Platform.select({
    ios: {
        sans:       'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold:   'Roboto_700Bold',
        mono:       'ui-monospace',
    },
    default: {
        sans:       'Roboto_400Regular',
        sansMedium: 'Roboto_500Medium',
        sansBold:   'Roboto_700Bold',
        mono:       'monospace',
    },
})

export const Spacing = {
    xs:  4,
    sm:  8,
    md:  16,
    lg:  24,
    xl:  32,
    xxl: 64,
} as const

// Card style constants (used in StyleSheet.create calls)
export const CardStyle = {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
} as const
```

- [ ] **Step 3: Commit**

```bash
git add tailwind.config.js src/constants/theme.ts
git commit -m "feat: extend design tokens with Broco brand colors and card styles"
```

---

## Task 3: TDEE + Macro Calculator (TDD)

**Files:**
- Create: `src/lib/utils/tdee.test.ts`
- Create: `src/lib/utils/tdee.ts`

- [ ] **Step 1: Write failing tests**

```ts
// src/lib/utils/tdee.test.ts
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
```

- [ ] **Step 2: Run tests — expect FAIL (module not found)**

```bash
npx jest src/lib/utils/tdee.test.ts --no-coverage
```

Expected: `Cannot find module './tdee'`

- [ ] **Step 3: Implement tdee.ts**

```ts
// src/lib/utils/tdee.ts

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
```

- [ ] **Step 4: Run tests — expect all PASS**

```bash
npx jest src/lib/utils/tdee.test.ts --no-coverage
```

Expected:
```
PASS src/lib/utils/tdee.test.ts
  calculateBMR
    ✓ calculates male BMR using Mifflin-St Jeor
    ✓ calculates female BMR using Mifflin-St Jeor
  calculateTDEE
    ✓ applies sedentary multiplier (1.2)
    ✓ applies moderate multiplier (1.55)
  calculateCalorieTarget
    ✓ subtracts 500 for lose goal
    ✓ adds 300 for gain goal
    ✓ returns TDEE unchanged for maintain goal
    ✓ floors calories at 1200 to prevent dangerous deficit
  calculateMacros
    ✓ calculates protein/carbs/fat grams from calorie target for lose goal
    ✓ calculates macros for gain goal
```

- [ ] **Step 5: Delete smoke test**

```bash
rm src/lib/utils/smoke.test.ts
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/utils/tdee.ts src/lib/utils/tdee.test.ts
git rm src/lib/utils/smoke.test.ts
git commit -m "feat: TDEE + macro calculator (Mifflin-St Jeor, TDD)"
```

---

## Task 4: MMKV Storage Layer

**Files:**
- Create: `src/lib/storage/keys.ts`
- Create: `src/lib/storage/index.ts`
- Create: `src/lib/storage/user.ts`
- Create: `src/lib/storage/user.test.ts`

- [ ] **Step 1: Create storage keys**

```ts
// src/lib/storage/keys.ts
export const STORAGE_KEYS = {
  USER_PROFILE:       'user_profile',
  USER_TARGETS:       'user_targets',
  LIFESTYLE:          'lifestyle',
  ONBOARDING_DONE:    'onboarding_done',
  STREAK:             'streak',
  LAST_COACH_MESSAGE: 'last_coach_message',
} as const
```

- [ ] **Step 2: Create MMKV singleton**

```ts
// src/lib/storage/index.ts
import { MMKV } from 'react-native-mmkv'

export const storage = new MMKV({ id: 'broco-storage' })
```

- [ ] **Step 3: Write failing tests for user storage helpers**

```ts
// src/lib/storage/user.test.ts
// Mock MMKV before any imports that use it.
// Expose clearAll so beforeEach can reset state between tests.
let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  MMKV: jest.fn().mockImplementation(() => ({
    set: (key: string, value: string) => mockStore.set(key, value),
    getString: (key: string) => mockStore.get(key),
    delete: (key: string) => mockStore.delete(key),
  })),
}))

import { saveUserProfile, getUserProfile, saveUserTargets, getUserTargets } from './user'
import type { UserProfile, UserTargets } from './user'

beforeEach(() => {
  mockStore = new Map()
})

const profile: UserProfile = {
  name: 'Lino',
  ageYears: 25,
  gender: 'male',
  heightCm: 175,
  currentWeightKg: 75,
  goalWeightKg: 70,
  goalType: 'lose',
}

const targets: UserTargets = {
  calories: 1500,
  proteinG: 131,
  carbsG: 131,
  fatG: 50,
}

describe('user profile storage', () => {
  it('returns null when no profile saved', () => {
    expect(getUserProfile()).toBeNull()
  })

  it('saves and retrieves user profile', () => {
    saveUserProfile(profile)
    expect(getUserProfile()).toEqual(profile)
  })
})

describe('user targets storage', () => {
  it('returns null when no targets saved', () => {
    expect(getUserTargets()).toBeNull()
  })

  it('saves and retrieves macro targets', () => {
    saveUserTargets(targets)
    expect(getUserTargets()).toEqual(targets)
  })
})
```

- [ ] **Step 4: Run tests — expect FAIL**

```bash
npx jest src/lib/storage/user.test.ts --no-coverage
```

Expected: `Cannot find module './user'`

- [ ] **Step 5: Implement user.ts**

```ts
// src/lib/storage/user.ts
import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { Gender, GoalType } from '@/lib/utils/tdee'

export type UserProfile = {
  name: string
  ageYears: number
  gender: Gender
  heightCm: number
  currentWeightKg: number
  goalWeightKg: number
  goalType: GoalType
}

export type UserTargets = {
  calories: number
  proteinG: number
  carbsG: number
  fatG: number
}

export function saveUserProfile(profile: UserProfile): void {
  storage.set(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile))
}

export function getUserProfile(): UserProfile | null {
  const raw = storage.getString(STORAGE_KEYS.USER_PROFILE)
  return raw ? (JSON.parse(raw) as UserProfile) : null
}

export function saveUserTargets(targets: UserTargets): void {
  storage.set(STORAGE_KEYS.USER_TARGETS, JSON.stringify(targets))
}

export function getUserTargets(): UserTargets | null {
  const raw = storage.getString(STORAGE_KEYS.USER_TARGETS)
  return raw ? (JSON.parse(raw) as UserTargets) : null
}

export function isOnboardingDone(): boolean {
  return storage.getString(STORAGE_KEYS.ONBOARDING_DONE) === 'true'
}

export function setOnboardingDone(): void {
  storage.set(STORAGE_KEYS.ONBOARDING_DONE, 'true')
}
```

- [ ] **Step 6: Run tests — expect all PASS**

```bash
npx jest src/lib/storage/user.test.ts --no-coverage
```

Expected:
```
PASS src/lib/storage/user.test.ts
  user profile storage
    ✓ saves and retrieves user profile
    ✓ returns null when no profile saved
  user targets storage
    ✓ saves and retrieves macro targets
    ✓ returns null when no targets saved
```

- [ ] **Step 7: Commit**

```bash
git add src/lib/storage/
git commit -m "feat: MMKV storage layer with typed user profile + targets helpers"
```

---

## Task 5: WatermelonDB Schema + Models

**Files:**
- Create: `src/lib/db/schema.ts`
- Create: `src/lib/db/models/MealEntry.ts`
- Create: `src/lib/db/models/WeightEntry.ts`
- Create: `src/lib/db/index.ts`

- [ ] **Step 1: Create database schema**

```ts
// src/lib/db/schema.ts
import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const dbSchema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'meal_entries',
      columns: [
        { name: 'logged_date', type: 'string' },   // 'YYYY-MM-DD'
        { name: 'meal_type', type: 'string' },     // 'breakfast'|'lunch'|'dinner'|'snack'
        { name: 'food_name', type: 'string' },
        { name: 'calories', type: 'number' },
        { name: 'protein_g', type: 'number' },
        { name: 'carbs_g', type: 'number' },
        { name: 'fat_g', type: 'number' },
        { name: 'portion_grams', type: 'number' },
        { name: 'created_at', type: 'number' },    // epoch ms
      ],
    }),
    tableSchema({
      name: 'weight_entries',
      columns: [
        { name: 'logged_date', type: 'string' },   // 'YYYY-MM-DD'
        { name: 'weight_kg', type: 'number' },
        { name: 'created_at', type: 'number' },    // epoch ms
      ],
    }),
  ],
})
```

- [ ] **Step 2: Create MealEntry model**

```ts
// src/lib/db/models/MealEntry.ts
import { Model } from '@nozbe/watermelondb'
import { field, readonly, date } from '@nozbe/watermelondb/decorators'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export class MealEntry extends Model {
  static table = 'meal_entries'

  @field('logged_date') loggedDate!: string
  @field('meal_type') mealType!: MealType
  @field('food_name') foodName!: string
  @field('calories') calories!: number
  @field('protein_g') proteinG!: number
  @field('carbs_g') carbsG!: number
  @field('fat_g') fatG!: number
  @field('portion_grams') portionGrams!: number
  @readonly @date('created_at') createdAt!: Date
}
```

- [ ] **Step 3: Create WeightEntry model**

```ts
// src/lib/db/models/WeightEntry.ts
import { Model } from '@nozbe/watermelondb'
import { field, readonly, date } from '@nozbe/watermelondb/decorators'

export class WeightEntry extends Model {
  static table = 'weight_entries'

  @field('logged_date') loggedDate!: string
  @field('weight_kg') weightKg!: number
  @readonly @date('created_at') createdAt!: Date
}
```

- [ ] **Step 4: Create DB singleton**

```ts
// src/lib/db/index.ts
import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import { dbSchema } from './schema'
import { MealEntry } from './models/MealEntry'
import { WeightEntry } from './models/WeightEntry'

const adapter = new SQLiteAdapter({
  schema: dbSchema,
  dbName: 'broco',
  jsi: true,        // uses JSI for best performance on Android
  onSetUpError: (error) => {
    console.error('WatermelonDB setup error:', error)
  },
})

export const database = new Database({
  adapter,
  modelClasses: [MealEntry, WeightEntry],
})

export { MealEntry, WeightEntry }
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/db/
git commit -m "feat: WatermelonDB schema and models (MealEntry, WeightEntry)"
```

---

## Task 6: Navigation Shell

**Files:**
- Modify: `src/app/_layout.tsx`
- Create: `src/app/(tabs)/_layout.tsx`
- Create: `src/app/(tabs)/index.tsx`
- Create: `src/app/(tabs)/log.tsx`
- Create: `src/app/(tabs)/insights.tsx`
- Create: `src/app/(tabs)/coach.tsx`
- Create: `src/app/(tabs)/profile.tsx`

- [ ] **Step 1: Update root layout to include DatabaseProvider**

```tsx
// src/app/_layout.tsx
import {
  Roboto_400Regular,
  Roboto_500Medium,
  Roboto_700Bold,
  Roboto_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/roboto'
import { DatabaseProvider } from '@nozbe/watermelondb/DatabaseProvider'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { database } from '@/lib/db'
import '@/global.css'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [loaded] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
    Roboto_800ExtraBold,
  })

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync()
  }, [loaded])

  if (!loaded) return null

  return (
    <DatabaseProvider database={database}>
      <Stack screenOptions={{ headerShown: false }} />
    </DatabaseProvider>
  )
}
```

- [ ] **Step 2: Create custom FAB tab button component**

```tsx
// src/components/FABTabButton.tsx
import { TouchableOpacity, View, StyleSheet } from 'react-native'
import { Colors } from '@/constants/theme'

type Props = {
  onPress?: () => void
  onLongPress?: () => void
}

export function FABTabButton({ onPress }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.fab} onPress={onPress} activeOpacity={0.85}>
        <View style={styles.plus}>
          {/* Horizontal bar */}
          <View style={[styles.bar, styles.horizontal]} />
          {/* Vertical bar */}
          <View style={[styles.bar, styles.vertical]} />
        </View>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.brandLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  plus: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  horizontal: {
    width: 18,
    height: 2.5,
  },
  vertical: {
    width: 2.5,
    height: 18,
  },
})
```

- [ ] **Step 3: Create tab navigator layout**

```tsx
// src/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FABTabButton } from '@/components/FABTabButton'
import { Colors } from '@/constants/theme'

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
  )
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.brandLight,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: '',
          tabBarButton: (props) => <FABTabButton onPress={props.onPress ?? undefined} />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: 'Insights',
          tabBarIcon: ({ focused }) => <TabIcon emoji="📈" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="coach"
        options={{
          title: 'Coach',
          tabBarIcon: ({ focused }) => <TabIcon emoji="💬" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon emoji="👤" focused={focused} />,
        }}
      />
    </Tabs>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#fff',
    borderTopColor: 'rgba(0,0,0,0.06)',
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === 'android' ? 64 : 80,
    paddingBottom: Platform.OS === 'android' ? 8 : 20,
    paddingTop: 8,
  },
  tabLabel: {
    fontFamily: 'Roboto_500Medium',
    fontSize: 11,
    marginTop: 2,
  },
})
```

- [ ] **Step 4: Create placeholder screens for each tab**

```tsx
// src/app/(tabs)/index.tsx
import { Text, View } from 'react-native'
export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <Text className="font-medium text-lg text-broccoli-500">🏠 Home — coming soon</Text>
    </View>
  )
}
```

```tsx
// src/app/(tabs)/log.tsx
import { Text, View } from 'react-native'
export default function LogScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <Text className="font-medium text-lg text-broccoli-500">📷 Log Food — coming soon</Text>
    </View>
  )
}
```

```tsx
// src/app/(tabs)/insights.tsx
import { Text, View } from 'react-native'
export default function InsightsScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <Text className="font-medium text-lg text-broccoli-500">📈 Insights — coming soon</Text>
    </View>
  )
}
```

```tsx
// src/app/(tabs)/coach.tsx
import { Text, View } from 'react-native'
export default function CoachScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <Text className="font-medium text-lg text-broccoli-500">💬 Coach — coming soon</Text>
    </View>
  )
}
```

```tsx
// src/app/(tabs)/profile.tsx
import { Text, View } from 'react-native'
export default function ProfileScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-page">
      <Text className="font-medium text-lg text-broccoli-500">👤 Profile — coming soon</Text>
    </View>
  )
}
```

- [ ] **Step 5: Build development client and verify navigation renders on Android**

```bash
npx expo run:android
```

Expected: App opens showing "Home — coming soon" screen. Tapping tab icons navigates between screens. Tapping the center FAB button opens the Log screen.

> If `npx expo run:android` fails due to missing Android SDK, set `ANDROID_HOME` env variable and ensure Android SDK Build Tools + an emulator or physical device are connected.

- [ ] **Step 6: Commit**

```bash
git add src/app/_layout.tsx src/app/(tabs)/ src/components/FABTabButton.tsx
git commit -m "feat: 5-tab navigation shell with FAB log button"
```

---

## Task 7: GreenHeader + Card Shared Components

**Files:**
- Create: `src/components/GreenHeader.tsx`
- Create: `src/components/Card.tsx`

- [ ] **Step 1: Create GreenHeader component**

```tsx
// src/components/GreenHeader.tsx
import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Colors } from '@/constants/theme'

type Props = {
  children: React.ReactNode
  style?: ViewStyle
  /** Extra bottom padding below header content — use for overlap card effect */
  extraBottomPad?: number
}

export function GreenHeader({ children, style, extraBottomPad = 0 }: Props) {
  const insets = useSafeAreaInsets()

  return (
    <LinearGradient
      colors={[Colors.brandDark, Colors.brandDefault]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        styles.gradient,
        {
          paddingTop: insets.top + 12,
          paddingBottom: 20 + extraBottomPad,
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  )
}

const styles = StyleSheet.create({
  gradient: {
    paddingHorizontal: 16,
    width: '100%',
  },
})
```

- [ ] **Step 2: Create Card component**

```tsx
// src/components/Card.tsx
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { CardStyle } from '@/constants/theme'

type Props = {
  children: React.ReactNode
  style?: ViewStyle
  /** Remove default padding for cards with full-bleed content */
  noPadding?: boolean
}

export function Card({ children, style, noPadding = false }: Props) {
  return (
    <View style={[styles.card, !noPadding && styles.padding, style]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: CardStyle.borderRadius,
    shadowColor: CardStyle.shadowColor,
    shadowOffset: CardStyle.shadowOffset,
    shadowOpacity: CardStyle.shadowOpacity,
    shadowRadius: CardStyle.shadowRadius,
    elevation: CardStyle.elevation,
  },
  padding: {
    padding: 14,
  },
})
```

- [ ] **Step 3: Verify components render by updating the Home placeholder**

```tsx
// src/app/(tabs)/index.tsx
import { ScrollView, Text, View } from 'react-native'
import { Card } from '@/components/Card'
import { GreenHeader } from '@/components/GreenHeader'

export default function HomeScreen() {
  return (
    <View className="flex-1 bg-page">
      <GreenHeader>
        <Text className="font-bold text-xl text-white">Good morning!</Text>
        <Text className="font-sans text-sm text-white/70">Wednesday, May 28</Text>
      </GreenHeader>
      <ScrollView className="flex-1 px-4 pt-4" contentContainerStyle={{ gap: 12 }}>
        <Card>
          <Text className="font-medium text-broccoli-500">Calories card — coming soon</Text>
        </Card>
        <Card>
          <Text className="font-medium text-broccoli-500">Macros card — coming soon</Text>
        </Card>
      </ScrollView>
    </View>
  )
}
```

- [ ] **Step 4: Reload dev build and confirm green header + white cards render correctly**

Hot-reload the dev build (press `r` in terminal or shake device → Reload).

Expected: Home screen shows a deep green gradient header with "Good morning!" text, followed by two white rounded cards on a grey background.

- [ ] **Step 5: Run all tests to confirm nothing broken**

```bash
npx jest --no-coverage
```

Expected: All tests pass (tdee + storage unit tests).

- [ ] **Step 6: Commit**

```bash
git add src/components/GreenHeader.tsx src/components/Card.tsx src/app/(tabs)/index.tsx
git commit -m "feat: GreenHeader and Card shared components, home placeholder updated"
```

---

## Plan 1 Complete

After all 7 tasks:
- ✅ Jest + testing-library configured, all tests passing
- ✅ Design tokens extended (page bg, macro accent colors)
- ✅ TDEE calculator tested and implemented
- ✅ MMKV storage layer with typed user helpers
- ✅ WatermelonDB schema + MealEntry + WeightEntry models
- ✅ 5-tab navigation shell running on Android dev build
- ✅ GreenHeader + Card shared components

**Next:** Plan 2 — Onboarding (5-step flow, TDEE calculation screen, user profile save)
