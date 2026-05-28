# Broco — Plan 2 of 5: Onboarding

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the 5-step first-run onboarding flow — Welcome, Goal, Lifestyle, Targets, AI Download — that collects the user's body stats, calculates TDEE + macro targets, saves everything to MMKV, and gates the main app behind completion.

**Architecture:** A `src/app/index.tsx` route guard redirects to either `/onboarding/welcome` (first launch) or `/(tabs)` (returning user) based on `isOnboardingDone()`. The onboarding is a Stack group at `src/app/onboarding/`. Intermediate data is accumulated in a MMKV draft key across screens; final save happens on the Targets screen before navigating to the AI Download step.

**Tech Stack:** expo-router Stack navigation, NativeWind v4, MMKV (existing), TDEE utils (existing), react-native-safe-area-context

**Design:** Bold & Modern — full-screen green gradient on Welcome, GreenHeader + white Cards on all other steps. Broco mascot rendered as the 🥦 emoji (swap for actual PNG asset when available).

---

## File Map

```
src/
  app/
    index.tsx                             CREATE — route guard (redirect on launch)
    onboarding/
      _layout.tsx                         CREATE — Stack, no header
      welcome.tsx                         CREATE — Step 0: name + CTA
      goal.tsx                            CREATE — Step 1: goal type + body stats
      lifestyle.tsx                       CREATE — Step 2: activity + sleep + IF
      targets.tsx                         CREATE — Step 3: TDEE display + review
      ai-download.tsx                     CREATE — Step 4: AI coach prompt + finalize
  lib/
    storage/
      keys.ts                             MODIFY — add ONBOARDING_DRAFT key
      user.ts                             MODIFY — make name optional in UserProfile
      lifestyle.ts                        CREATE — Lifestyle type + MMKV helpers
      lifestyle.test.ts                   CREATE — TDD tests
      onboarding-draft.ts                 CREATE — draft state helpers across screens
      onboarding-draft.test.ts            CREATE — TDD tests
```

---

## Task 1: Lifestyle + Onboarding Draft Storage (TDD)

**Files:**
- Modify: `src/lib/storage/keys.ts`
- Modify: `src/lib/storage/user.ts`
- Create: `src/lib/storage/lifestyle.ts`
- Create: `src/lib/storage/lifestyle.test.ts`
- Create: `src/lib/storage/onboarding-draft.ts`
- Create: `src/lib/storage/onboarding-draft.test.ts`

- [ ] **Step 1: Add ONBOARDING_DRAFT key + make UserProfile.name optional**

```ts
// src/lib/storage/keys.ts
export const STORAGE_KEYS = {
  USER_PROFILE:       'user_profile',
  USER_TARGETS:       'user_targets',
  LIFESTYLE:          'lifestyle',
  ONBOARDING_DONE:    'onboarding_done',
  ONBOARDING_DRAFT:   'onboarding_draft',
  STREAK:             'streak',
  LAST_COACH_MESSAGE: 'last_coach_message',
} as const
```

In `src/lib/storage/user.ts`, make `name` optional (it's set on Welcome screen, not required for TDEE):

Change line 6 from `name: string` to `name?: string`

- [ ] **Step 2: Write failing tests for lifestyle storage**

```ts
// src/lib/storage/lifestyle.test.ts
import { jest, describe, it, expect, beforeEach } from '@jest/globals'

let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (k: string, v: string) => mockStore.set(k, v),
    getString: (k: string) => mockStore.get(k),
    delete: (k: string) => mockStore.delete(k),
  })),
}))

import { saveLifestyle, getLifestyle } from './lifestyle'
import type { Lifestyle } from './lifestyle'

beforeEach(() => { mockStore = new Map() })

const lifestyle: Lifestyle = {
  activityLevel: 'moderate',
  sleepHours: 7,
  ifWindowHours: 16,
  waterTargetGlasses: 8,
}

describe('lifestyle storage', () => {
  it('returns null when nothing saved', () => {
    expect(getLifestyle()).toBeNull()
  })

  it('saves and retrieves lifestyle', () => {
    saveLifestyle(lifestyle)
    expect(getLifestyle()).toEqual(lifestyle)
  })

  it('allows null ifWindowHours (no fasting)', () => {
    saveLifestyle({ ...lifestyle, ifWindowHours: null })
    expect(getLifestyle()?.ifWindowHours).toBeNull()
  })
})
```

- [ ] **Step 3: Run lifestyle tests — expect FAIL**

```bash
npx jest src/lib/storage/lifestyle.test.ts --no-coverage
```

Expected: `Cannot find module './lifestyle'`

- [ ] **Step 4: Implement lifestyle.ts**

```ts
// src/lib/storage/lifestyle.ts
import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { ActivityLevel } from '@/lib/utils/tdee'

export type Lifestyle = {
  activityLevel: ActivityLevel
  sleepHours: number
  ifWindowHours: number | null  // null = no intermittent fasting
  waterTargetGlasses: number
}

export function saveLifestyle(lifestyle: Lifestyle): void {
  storage.set(STORAGE_KEYS.LIFESTYLE, JSON.stringify(lifestyle))
}

export function getLifestyle(): Lifestyle | null {
  const raw = storage.getString(STORAGE_KEYS.LIFESTYLE)
  return raw ? (JSON.parse(raw) as Lifestyle) : null
}
```

- [ ] **Step 5: Run lifestyle tests — expect PASS**

```bash
npx jest src/lib/storage/lifestyle.test.ts --no-coverage
```

Expected: 3 tests passing.

- [ ] **Step 6: Write failing tests for onboarding draft**

```ts
// src/lib/storage/onboarding-draft.test.ts
import { jest, describe, it, expect, beforeEach } from '@jest/globals'

let mockStore = new Map<string, string>()

jest.mock('react-native-mmkv', () => ({
  createMMKV: jest.fn().mockImplementation(() => ({
    set: (k: string, v: string) => mockStore.set(k, v),
    getString: (k: string) => mockStore.get(k),
    delete: (k: string) => mockStore.delete(k),
  })),
}))

import {
  saveOnboardingDraft,
  getOnboardingDraft,
  clearOnboardingDraft,
} from './onboarding-draft'

beforeEach(() => { mockStore = new Map() })

describe('onboarding draft', () => {
  it('returns empty object when nothing saved', () => {
    expect(getOnboardingDraft()).toEqual({})
  })

  it('saves and retrieves partial draft', () => {
    saveOnboardingDraft({ goalType: 'lose', currentWeightKg: 80 })
    expect(getOnboardingDraft()).toEqual({ goalType: 'lose', currentWeightKg: 80 })
  })

  it('merges new fields with existing draft', () => {
    saveOnboardingDraft({ goalType: 'lose' })
    const existing = getOnboardingDraft()
    saveOnboardingDraft({ ...existing, activityLevel: 'moderate' })
    const result = getOnboardingDraft()
    expect(result.goalType).toBe('lose')
    expect(result.activityLevel).toBe('moderate')
  })

  it('clears the draft', () => {
    saveOnboardingDraft({ goalType: 'gain' })
    clearOnboardingDraft()
    expect(getOnboardingDraft()).toEqual({})
  })
})
```

- [ ] **Step 7: Run draft tests — expect FAIL**

```bash
npx jest src/lib/storage/onboarding-draft.test.ts --no-coverage
```

Expected: `Cannot find module './onboarding-draft'`

- [ ] **Step 8: Implement onboarding-draft.ts**

```ts
// src/lib/storage/onboarding-draft.ts
import { storage } from './index'
import { STORAGE_KEYS } from './keys'
import type { Gender, GoalType, ActivityLevel } from '@/lib/utils/tdee'

export type OnboardingDraft = {
  name?: string
  goalType?: GoalType
  currentWeightKg?: number
  goalWeightKg?: number
  ageYears?: number
  gender?: Gender
  heightCm?: number
  activityLevel?: ActivityLevel
  sleepHours?: number
  ifWindowHours?: number | null
  waterTargetGlasses?: number
}

export function saveOnboardingDraft(draft: OnboardingDraft): void {
  storage.set(STORAGE_KEYS.ONBOARDING_DRAFT, JSON.stringify(draft))
}

export function getOnboardingDraft(): OnboardingDraft {
  const raw = storage.getString(STORAGE_KEYS.ONBOARDING_DRAFT)
  return raw ? (JSON.parse(raw) as OnboardingDraft) : {}
}

export function clearOnboardingDraft(): void {
  storage.delete(STORAGE_KEYS.ONBOARDING_DRAFT)
}
```

- [ ] **Step 9: Run all tests — expect all PASS**

```bash
npx jest --no-coverage
```

Expected: all tests passing (16 total: 14 existing + 3 lifestyle + 4 draft).

- [ ] **Step 10: Wait — 16 not 17. Recount: 14 + 3 + 4 = 21. Verify count matches output.**

- [ ] **Step 11: Commit**

```bash
git add src/lib/storage/
git commit -m "feat: lifestyle + onboarding draft storage (TDD)"
```

---

## Task 2: Route Guard + Onboarding Shell

**Files:**
- Create: `src/app/index.tsx`
- Create: `src/app/onboarding/_layout.tsx`

- [ ] **Step 1: Create route guard**

```tsx
// src/app/index.tsx
import { Redirect } from 'expo-router'
import { isOnboardingDone } from '@/lib/storage/user'

export default function Index() {
  return isOnboardingDone()
    ? <Redirect href="/(tabs)" />
    : <Redirect href="/onboarding/welcome" />
}
```

- [ ] **Step 2: Create onboarding stack layout**

```tsx
// src/app/onboarding/_layout.tsx
import { Stack } from 'expo-router'

export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/index.tsx src/app/onboarding/_layout.tsx
git commit -m "feat: route guard and onboarding stack navigator"
```

---

## Task 3: Welcome + Goal Screens

**Files:**
- Create: `src/app/onboarding/welcome.tsx`
- Create: `src/app/onboarding/goal.tsx`

- [ ] **Step 1: Create Welcome screen**

```tsx
// src/app/onboarding/welcome.tsx
import { router } from 'expo-router'
import { useState } from 'react'
import {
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
import { saveOnboardingDraft } from '@/lib/storage/onboarding-draft'
import { Colors } from '@/constants/theme'

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets()
  const [name, setName] = useState('')

  function handleContinue() {
    saveOnboardingDraft({ name: name.trim() || undefined })
    router.push('/onboarding/goal')
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Mascot */}
        <Text style={styles.mascot}>🥦</Text>

        {/* App name */}
        <Text style={styles.appName}>Broco</Text>
        <Text style={styles.tagline}>Your private offline nutrition coach.</Text>
        <Text style={styles.sub}>No account. No cloud. No catch.</Text>

        {/* Name input */}
        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>What should I call you?</Text>
          <TextInput
            style={styles.input}
            placeholder="Your name (optional)"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={handleContinue}
          />
        </View>

        {/* CTA */}
        <TouchableOpacity style={styles.button} onPress={handleContinue} activeOpacity={0.85}>
          <Text style={styles.buttonText}>Let's go →</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.brandDark,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  mascot: {
    fontSize: 80,
    marginBottom: 16,
  },
  appName: {
    fontSize: 42,
    fontFamily: 'Roboto_700Bold',
    color: '#fff',
    marginBottom: 8,
  },
  tagline: {
    fontSize: 18,
    fontFamily: 'Roboto_400Regular',
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 6,
  },
  sub: {
    fontSize: 14,
    fontFamily: 'Roboto_400Regular',
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    marginBottom: 48,
  },
  inputSection: {
    width: '100%',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Roboto_500Medium',
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: 'Roboto_400Regular',
    color: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 40,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 17,
    fontFamily: 'Roboto_700Bold',
    color: Colors.brandDark,
  },
})
```

- [ ] **Step 2: Create Goal screen**

```tsx
// src/app/onboarding/goal.tsx
import { router } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { GreenHeader } from '@/components/GreenHeader'
import { Card } from '@/components/Card'
import { getOnboardingDraft, saveOnboardingDraft } from '@/lib/storage/onboarding-draft'
import { Colors } from '@/constants/theme'
import type { GoalType, Gender } from '@/lib/utils/tdee'

const GOAL_OPTIONS: { key: GoalType; label: string; emoji: string; description: string }[] = [
  { key: 'lose',     label: 'Lose Weight',    emoji: '📉', description: 'Calorie deficit, preserve muscle' },
  { key: 'maintain', label: 'Stay Healthy',   emoji: '⚖️', description: 'Maintain current weight' },
  { key: 'gain',     label: 'Build Muscle',   emoji: '💪', description: 'Calorie surplus, build strength' },
]

const GENDER_OPTIONS: { key: Gender; label: string }[] = [
  { key: 'male',   label: 'Male' },
  { key: 'female', label: 'Female' },
]

export default function GoalScreen() {
  const draft = getOnboardingDraft()

  const [goalType, setGoalType] = useState<GoalType>(draft.goalType ?? 'lose')
  const [currentWeight, setCurrentWeight] = useState(draft.currentWeightKg?.toString() ?? '')
  const [goalWeight, setGoalWeight] = useState(draft.goalWeightKg?.toString() ?? '')
  const [age, setAge] = useState(draft.ageYears?.toString() ?? '')
  const [height, setHeight] = useState(draft.heightCm?.toString() ?? '')
  const [gender, setGender] = useState<Gender>(draft.gender ?? 'male')

  const isValid =
    currentWeight !== '' &&
    age !== '' &&
    height !== '' &&
    (goalType === 'maintain' || goalWeight !== '')

  function handleContinue() {
    if (!isValid) return
    saveOnboardingDraft({
      ...draft,
      goalType,
      currentWeightKg: parseFloat(currentWeight),
      goalWeightKg:    goalType === 'maintain' ? parseFloat(currentWeight) : parseFloat(goalWeight),
      ageYears:        parseInt(age, 10),
      heightCm:        parseFloat(height),
      gender,
    })
    router.push('/onboarding/lifestyle')
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <GreenHeader>
        <Text style={styles.stepLabel}>Step 1 of 4</Text>
        <Text style={styles.stepTitle}>Your Goal</Text>
      </GreenHeader>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Goal type selector */}
        <Text style={styles.sectionLabel}>What's your goal?</Text>
        {GOAL_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.optionCard, goalType === opt.key && styles.optionCardSelected]}
            onPress={() => setGoalType(opt.key)}
            activeOpacity={0.8}
          >
            <Text style={styles.optionEmoji}>{opt.emoji}</Text>
            <View style={styles.optionText}>
              <Text style={[styles.optionLabel, goalType === opt.key && styles.optionLabelSelected]}>
                {opt.label}
              </Text>
              <Text style={styles.optionDesc}>{opt.description}</Text>
            </View>
            {goalType === opt.key && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>
        ))}

        {/* Body stats */}
        <Text style={[styles.sectionLabel, { marginTop: 20 }]}>Your body stats</Text>
        <Card style={styles.statsCard}>
          {/* Gender */}
          <Text style={styles.fieldLabel}>Biological sex</Text>
          <View style={styles.genderRow}>
            {GENDER_OPTIONS.map((g) => (
              <TouchableOpacity
                key={g.key}
                style={[styles.genderChip, gender === g.key && styles.genderChipSelected]}
                onPress={() => setGender(g.key)}
              >
                <Text style={[styles.genderChipText, gender === g.key && styles.genderChipTextSelected]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Weight inputs */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Current weight (kg)</Text>
              <TextInput
                style={styles.numInput}
                value={currentWeight}
                onChangeText={setCurrentWeight}
                keyboardType="decimal-pad"
                placeholder="75"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            {goalType !== 'maintain' && (
              <View style={styles.halfField}>
                <Text style={styles.fieldLabel}>Goal weight (kg)</Text>
                <TextInput
                  style={styles.numInput}
                  value={goalWeight}
                  onChangeText={setGoalWeight}
                  keyboardType="decimal-pad"
                  placeholder="70"
                  placeholderTextColor={Colors.textMuted}
                />
              </View>
            )}
          </View>

          {/* Age + Height */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Age (years)</Text>
              <TextInput
                style={styles.numInput}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                placeholder="25"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Height (cm)</Text>
              <TextInput
                style={styles.numInput}
                value={height}
                onChangeText={setHeight}
                keyboardType="decimal-pad"
                placeholder="175"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>
        </Card>

        {/* Continue button */}
        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={handleContinue}
          activeOpacity={0.85}
          disabled={!isValid}
        >
          <Text style={styles.buttonText}>Continue →</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container:     { flex: 1, backgroundColor: Colors.pageBg },
  scroll:        { flex: 1 },
  content:       { padding: 16, paddingBottom: 40 },
  stepLabel:     { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.7)', marginBottom: 2 },
  stepTitle:     { fontSize: 22, fontFamily: 'Roboto_700Bold', color: '#fff' },
  sectionLabel:  { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.textSecondary, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  optionCard:    { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2, borderWidth: 2, borderColor: 'transparent' },
  optionCardSelected: { borderColor: Colors.brandLight },
  optionEmoji:   { fontSize: 24, marginRight: 12 },
  optionText:    { flex: 1 },
  optionLabel:   { fontSize: 15, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  optionLabelSelected: { color: Colors.brandLight },
  optionDesc:    { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  checkmark:     { fontSize: 18, color: Colors.brandLight, fontFamily: 'Roboto_700Bold' },
  statsCard:     { marginBottom: 20 },
  fieldLabel:    { fontSize: 12, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary, marginBottom: 6, marginTop: 12 },
  genderRow:     { flexDirection: 'row', gap: 10 },
  genderChip:    { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1.5, borderColor: Colors.textMuted, alignItems: 'center' },
  genderChipSelected: { borderColor: Colors.brandLight, backgroundColor: Colors.brandPale },
  genderChipText: { fontSize: 14, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary },
  genderChipTextSelected: { color: Colors.brandLight },
  row:           { flexDirection: 'row', gap: 12 },
  halfField:     { flex: 1 },
  numInput:      { backgroundColor: Colors.pageBg, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary },
  button:        { backgroundColor: Colors.brandLight, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  buttonDisabled: { opacity: 0.4 },
  buttonText:    { fontSize: 17, fontFamily: 'Roboto_700Bold', color: '#fff' },
})
```

- [ ] **Step 3: Commit**

```bash
git add src/app/onboarding/welcome.tsx src/app/onboarding/goal.tsx
git commit -m "feat: onboarding Welcome and Goal screens"
```

---

## Task 4: Lifestyle + Targets Screens

**Files:**
- Create: `src/app/onboarding/lifestyle.tsx`
- Create: `src/app/onboarding/targets.tsx`

- [ ] **Step 1: Create Lifestyle screen**

```tsx
// src/app/onboarding/lifestyle.tsx
import { router } from 'expo-router'
import { useState } from 'react'
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { GreenHeader } from '@/components/GreenHeader'
import { Card } from '@/components/Card'
import { getOnboardingDraft, saveOnboardingDraft } from '@/lib/storage/onboarding-draft'
import { Colors } from '@/constants/theme'
import type { ActivityLevel } from '@/lib/utils/tdee'

const ACTIVITY_OPTIONS: { key: ActivityLevel; label: string; emoji: string; description: string }[] = [
  { key: 'sedentary',   label: 'Sedentary',        emoji: '🪑', description: 'Desk job, little to no exercise' },
  { key: 'light',       label: 'Lightly Active',   emoji: '🚶', description: 'Light exercise 1–3 days/week' },
  { key: 'moderate',    label: 'Moderately Active', emoji: '🏃', description: 'Moderate exercise 3–5 days/week' },
  { key: 'very_active', label: 'Very Active',       emoji: '⚡', description: 'Hard exercise 6–7 days/week' },
]

export default function LifestyleScreen() {
  const draft = getOnboardingDraft()

  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(draft.activityLevel ?? 'moderate')
  const [sleepHours, setSleepHours] = useState(draft.sleepHours?.toString() ?? '7')
  const [ifEnabled, setIfEnabled] = useState(draft.ifWindowHours != null)
  const [ifHours, setIfHours] = useState(draft.ifWindowHours?.toString() ?? '16')
  const [waterGlasses, setWaterGlasses] = useState(draft.waterTargetGlasses?.toString() ?? '8')

  function handleContinue() {
    saveOnboardingDraft({
      ...draft,
      activityLevel,
      sleepHours: parseFloat(sleepHours) || 7,
      ifWindowHours: ifEnabled ? (parseFloat(ifHours) || 16) : null,
      waterTargetGlasses: parseFloat(waterGlasses) || 8,
    })
    router.push('/onboarding/targets')
  }

  return (
    <View style={styles.container}>
      <GreenHeader>
        <Text style={styles.stepLabel}>Step 2 of 4</Text>
        <Text style={styles.stepTitle}>Your Lifestyle</Text>
      </GreenHeader>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Activity level */}
        <Text style={styles.sectionLabel}>Activity level</Text>
        {ACTIVITY_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.optionCard, activityLevel === opt.key && styles.optionCardSelected]}
            onPress={() => setActivityLevel(opt.key)}
            activeOpacity={0.8}
          >
            <Text style={styles.optionEmoji}>{opt.emoji}</Text>
            <View style={styles.optionText}>
              <Text style={[styles.optionLabel, activityLevel === opt.key && styles.optionLabelSelected]}>
                {opt.label}
              </Text>
              <Text style={styles.optionDesc}>{opt.description}</Text>
            </View>
            {activityLevel === opt.key && <Text style={styles.checkmark}>✓</Text>}
          </TouchableOpacity>
        ))}

        {/* Sleep + Water */}
        <Card style={styles.statsCard}>
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Sleep (hours/night)</Text>
              <TextInput
                style={styles.numInput}
                value={sleepHours}
                onChangeText={setSleepHours}
                keyboardType="decimal-pad"
                placeholder="7"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Water (glasses/day)</Text>
              <TextInput
                style={styles.numInput}
                value={waterGlasses}
                onChangeText={setWaterGlasses}
                keyboardType="decimal-pad"
                placeholder="8"
                placeholderTextColor={Colors.textMuted}
              />
            </View>
          </View>
        </Card>

        {/* Intermittent Fasting */}
        <Card style={styles.ifCard}>
          <View style={styles.ifToggleRow}>
            <View>
              <Text style={styles.ifTitle}>Intermittent Fasting</Text>
              <Text style={styles.ifSubtitle}>Optional — track your eating window</Text>
            </View>
            <Switch
              value={ifEnabled}
              onValueChange={setIfEnabled}
              trackColor={{ true: Colors.brandLight }}
              thumbColor="#fff"
            />
          </View>
          {ifEnabled && (
            <View style={{ marginTop: 12 }}>
              <Text style={styles.fieldLabel}>Fasting window (hours)</Text>
              <TextInput
                style={styles.numInput}
                value={ifHours}
                onChangeText={setIfHours}
                keyboardType="number-pad"
                placeholder="16"
                placeholderTextColor={Colors.textMuted}
              />
              <Text style={styles.ifHint}>e.g. 16 = eat between 12pm–8pm</Text>
            </View>
          )}
        </Card>

        <TouchableOpacity style={styles.button} onPress={handleContinue} activeOpacity={0.85}>
          <Text style={styles.buttonText}>Continue →</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.pageBg },
  scroll:             { flex: 1 },
  content:            { padding: 16, paddingBottom: 40 },
  stepLabel:          { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.7)', marginBottom: 2 },
  stepTitle:          { fontSize: 22, fontFamily: 'Roboto_700Bold', color: '#fff' },
  sectionLabel:       { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.textSecondary, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  optionCard:         { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2, borderWidth: 2, borderColor: 'transparent' },
  optionCardSelected: { borderColor: Colors.brandLight },
  optionEmoji:        { fontSize: 22, marginRight: 12 },
  optionText:         { flex: 1 },
  optionLabel:        { fontSize: 14, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  optionLabelSelected: { color: Colors.brandLight },
  optionDesc:         { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  checkmark:          { fontSize: 16, color: Colors.brandLight },
  statsCard:          { marginTop: 20, marginBottom: 12 },
  row:                { flexDirection: 'row', gap: 12 },
  halfField:          { flex: 1 },
  fieldLabel:         { fontSize: 12, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary, marginBottom: 6, marginTop: 4 },
  numInput:           { backgroundColor: Colors.pageBg, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary },
  ifCard:             { marginBottom: 20 },
  ifToggleRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ifTitle:            { fontSize: 15, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  ifSubtitle:         { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  ifHint:             { fontSize: 11, color: Colors.textMuted, fontFamily: 'Roboto_400Regular', marginTop: 4 },
  button:             { backgroundColor: Colors.brandLight, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  buttonText:         { fontSize: 17, fontFamily: 'Roboto_700Bold', color: '#fff' },
})
```

- [ ] **Step 2: Create Targets screen**

```tsx
// src/app/onboarding/targets.tsx
import { router } from 'expo-router'
import { useState } from 'react'
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { GreenHeader } from '@/components/GreenHeader'
import { Card } from '@/components/Card'
import { getOnboardingDraft, clearOnboardingDraft } from '@/lib/storage/onboarding-draft'
import { saveUserProfile, saveUserTargets } from '@/lib/storage/user'
import { saveLifestyle } from '@/lib/storage/lifestyle'
import {
  calculateBMR,
  calculateTDEE,
  calculateCalorieTarget,
  calculateMacros,
} from '@/lib/utils/tdee'
import { Colors } from '@/constants/theme'

export default function TargetsScreen() {
  const draft = getOnboardingDraft()

  // Calculate initial targets from draft data
  const bmr = calculateBMR(
    draft.currentWeightKg ?? 70,
    draft.heightCm ?? 170,
    draft.ageYears ?? 25,
    draft.gender ?? 'male',
  )
  const tdee = calculateTDEE(bmr, draft.activityLevel ?? 'moderate')
  const initialCalories = calculateCalorieTarget(tdee, draft.goalType ?? 'maintain')
  const initialMacros = calculateMacros(initialCalories, draft.goalType ?? 'maintain')

  const [calories, setCalories] = useState(initialCalories.toString())
  const [proteinG, setProteinG] = useState(initialMacros.proteinG.toString())
  const [carbsG, setCarbsG] = useState(initialMacros.carbsG.toString())
  const [fatG, setFatG] = useState(initialMacros.fatG.toString())

  function handleConfirm() {
    // Save UserProfile
    saveUserProfile({
      name:             draft.name,
      ageYears:         draft.ageYears ?? 25,
      gender:           draft.gender ?? 'male',
      heightCm:         draft.heightCm ?? 170,
      currentWeightKg:  draft.currentWeightKg ?? 70,
      goalWeightKg:     draft.goalWeightKg ?? 70,
      goalType:         draft.goalType ?? 'maintain',
    })

    // Save UserTargets
    saveUserTargets({
      calories: parseInt(calories, 10) || initialCalories,
      proteinG: parseInt(proteinG, 10) || initialMacros.proteinG,
      carbsG:   parseInt(carbsG, 10)   || initialMacros.carbsG,
      fatG:     parseInt(fatG, 10)     || initialMacros.fatG,
    })

    // Save Lifestyle
    saveLifestyle({
      activityLevel:      draft.activityLevel ?? 'moderate',
      sleepHours:         draft.sleepHours ?? 7,
      ifWindowHours:      draft.ifWindowHours ?? null,
      waterTargetGlasses: draft.waterTargetGlasses ?? 8,
    })

    clearOnboardingDraft()
    router.push('/onboarding/ai-download')
  }

  const goalLabels = { lose: '📉 Lose Weight', maintain: '⚖️ Stay Healthy', gain: '💪 Build Muscle' }

  return (
    <View style={styles.container}>
      <GreenHeader>
        <Text style={styles.stepLabel}>Step 3 of 4</Text>
        <Text style={styles.stepTitle}>Your Daily Targets</Text>
      </GreenHeader>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Broco message */}
        <Card style={styles.brocoCard}>
          <View style={styles.brocoRow}>
            <Text style={styles.brocoEmoji}>🥦</Text>
            <View style={styles.brocoText}>
              <Text style={styles.brocoLabel}>Broco says</Text>
              <Text style={styles.brocoMessage}>
                Based on your stats, here are your daily targets for{' '}
                <Text style={styles.goalBold}>{goalLabels[draft.goalType ?? 'maintain']}</Text>.
                {'\n'}Feel free to adjust them!
              </Text>
            </View>
          </View>
        </Card>

        {/* Calorie target */}
        <Card style={styles.calorieCard}>
          <Text style={styles.calorieLabel}>Daily Calories</Text>
          <View style={styles.calorieRow}>
            <TouchableOpacity
              style={styles.adj}
              onPress={() => setCalories((v) => Math.max(1000, (parseInt(v, 10) || 0) - 50).toString())}
            >
              <Text style={styles.adjText}>−</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.calorieInput}
              value={calories}
              onChangeText={setCalories}
              keyboardType="number-pad"
            />
            <TouchableOpacity
              style={styles.adj}
              onPress={() => setCalories((v) => ((parseInt(v, 10) || 0) + 50).toString())}
            >
              <Text style={styles.adjText}>+</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.calorieUnit}>kcal / day</Text>
        </Card>

        {/* Macro breakdown */}
        <Text style={styles.sectionLabel}>Macro breakdown</Text>
        <Card>
          {[
            { label: 'Protein', value: proteinG, setter: setProteinG, color: Colors.protein, unit: 'g' },
            { label: 'Carbs',   value: carbsG,   setter: setCarbsG,   color: Colors.carbs,   unit: 'g' },
            { label: 'Fat',     value: fatG,      setter: setFatG,     color: Colors.fat,     unit: 'g' },
          ].map((macro) => (
            <View key={macro.label} style={styles.macroRow}>
              <View style={[styles.macroDot, { backgroundColor: macro.color }]} />
              <Text style={styles.macroLabel}>{macro.label}</Text>
              <View style={styles.macroInput}>
                <TextInput
                  style={styles.macroNumInput}
                  value={macro.value}
                  onChangeText={macro.setter}
                  keyboardType="number-pad"
                />
                <Text style={styles.macroUnit}>{macro.unit}</Text>
              </View>
            </View>
          ))}
        </Card>

        <TouchableOpacity style={styles.button} onPress={handleConfirm} activeOpacity={0.85}>
          <Text style={styles.buttonText}>These look good! →</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.pageBg },
  scroll:       { flex: 1 },
  content:      { padding: 16, paddingBottom: 40 },
  stepLabel:    { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.7)', marginBottom: 2 },
  stepTitle:    { fontSize: 22, fontFamily: 'Roboto_700Bold', color: '#fff' },
  sectionLabel: { fontSize: 13, fontFamily: 'Roboto_700Bold', color: Colors.textSecondary, marginBottom: 10, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5 },
  brocoCard:    { marginBottom: 16 },
  brocoRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  brocoEmoji:   { fontSize: 32 },
  brocoText:    { flex: 1 },
  brocoLabel:   { fontSize: 11, fontFamily: 'Roboto_700Bold', color: Colors.brandLight, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  brocoMessage: { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary, lineHeight: 20 },
  goalBold:     { fontFamily: 'Roboto_700Bold', color: Colors.textPrimary },
  calorieCard:  { marginBottom: 16, alignItems: 'center', paddingVertical: 20 },
  calorieLabel: { fontSize: 13, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary, marginBottom: 12 },
  calorieRow:   { flexDirection: 'row', alignItems: 'center', gap: 16 },
  adj:          { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.brandPale, alignItems: 'center', justifyContent: 'center' },
  adjText:      { fontSize: 22, fontFamily: 'Roboto_700Bold', color: Colors.brandLight },
  calorieInput: { fontSize: 36, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary, textAlign: 'center', minWidth: 100 },
  calorieUnit:  { fontSize: 13, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 6 },
  macroRow:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#f0f0f0' },
  macroDot:     { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  macroLabel:   { flex: 1, fontSize: 15, fontFamily: 'Roboto_500Medium', color: Colors.textPrimary },
  macroInput:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  macroNumInput: { fontSize: 16, fontFamily: 'Roboto_700Bold', color: Colors.textPrimary, textAlign: 'right', minWidth: 52, borderBottomWidth: 1, borderBottomColor: '#ddd', paddingBottom: 2 },
  macroUnit:    { fontSize: 13, color: Colors.textMuted, fontFamily: 'Roboto_400Regular' },
  button:       { backgroundColor: Colors.brandLight, borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  buttonText:   { fontSize: 17, fontFamily: 'Roboto_700Bold', color: '#fff' },
})
```

- [ ] **Step 3: Commit**

```bash
git add src/app/onboarding/lifestyle.tsx src/app/onboarding/targets.tsx
git commit -m "feat: onboarding Lifestyle and Targets screens"
```

---

## Task 5: AI Download Screen + Finalization

**Files:**
- Create: `src/app/onboarding/ai-download.tsx`

- [ ] **Step 1: Create AI Download screen**

```tsx
// src/app/onboarding/ai-download.tsx
import { router } from 'expo-router'
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { setOnboardingDone } from '@/lib/storage/user'
import { Colors } from '@/constants/theme'

export default function AiDownloadScreen() {
  const insets = useSafeAreaInsets()

  function finish() {
    setOnboardingDone()
    router.replace('/(tabs)')
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.stepLabel}>Step 4 of 4</Text>
        <Text style={styles.title}>Meet Your Coach</Text>
      </View>

      {/* Mascot + info */}
      <View style={styles.body}>
        <Text style={styles.mascot}>🥦</Text>
        <Text style={styles.name}>Broco Coach</Text>
        <Text style={styles.description}>
          An AI that knows your goals and helps you hit them — completely offline and private.
          Ask anything about nutrition, get meal suggestions, and stay accountable.
        </Text>

        <View style={styles.infoRow}>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>📵 100% Offline</Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>🔒 Private</Text>
          </View>
          <View style={styles.infoBadge}>
            <Text style={styles.infoBadgeText}>🆓 Free</Text>
          </View>
        </View>

        <Text style={styles.sizeNote}>~2.0 GB · Downloads once · Works forever offline</Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.downloadButton} onPress={finish} activeOpacity={0.85}>
          <Text style={styles.downloadButtonText}>Download Broco Coach</Text>
          <Text style={styles.downloadButtonSub}>~2.0 GB — requires Wi-Fi</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipButton} onPress={finish} activeOpacity={0.7}>
          <Text style={styles.skipText}>Skip for now — download later from Profile</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.brandDark, paddingHorizontal: 24 },
  header:             { marginBottom: 32 },
  stepLabel:          { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  title:              { fontSize: 28, fontFamily: 'Roboto_700Bold', color: '#fff' },
  body:               { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mascot:             { fontSize: 72, marginBottom: 16 },
  name:               { fontSize: 24, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 12 },
  description:        { fontSize: 15, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.8)', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  infoRow:            { flexDirection: 'row', gap: 8, marginBottom: 16 },
  infoBadge:          { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12 },
  infoBadgeText:      { fontSize: 12, fontFamily: 'Roboto_500Medium', color: '#fff' },
  sizeNote:           { fontSize: 12, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.5)' },
  actions:            { gap: 12 },
  downloadButton:     { backgroundColor: '#fff', borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  downloadButtonText: { fontSize: 17, fontFamily: 'Roboto_700Bold', color: Colors.brandDark },
  downloadButtonSub:  { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, marginTop: 2 },
  skipButton:         { paddingVertical: 12, alignItems: 'center' },
  skipText:           { fontSize: 14, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.6)', textDecorationLine: 'underline' },
})
```

- [ ] **Step 2: Run all tests**

```bash
npx jest --no-coverage
```

Expected: all tests passing (21 total).

- [ ] **Step 3: Commit**

```bash
git add src/app/onboarding/ai-download.tsx
git commit -m "feat: AI Download screen and onboarding finalization"
```

---

## Plan 2 Complete

After all 5 tasks:
- ✅ First launch → onboarding flow (Welcome → Goal → Lifestyle → Targets → AI Download)
- ✅ Returning user → straight to `/(tabs)` home screen
- ✅ UserProfile + UserTargets + Lifestyle saved to MMKV on Targets screen
- ✅ Onboarding marked done before entering tabs
- ✅ All tests passing

**Next:** Plan 3 — Food Logging (Home dashboard, camera + Food101, manual search, barcode scanner)
