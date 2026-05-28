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
  const hour = new Date().getHours()
  const eatingWindowStart = 12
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

  function handleAddFood() {
    router.push('/log' as any)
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
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${caloriePct * 100}%` as any }]} />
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
              <View style={[styles.waterBarFill, { width: `${Math.min(waterCount / waterTarget, 1) * 100}%` as any }]} />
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
                  ? 'Start logging your meals to track your progress today!'
                  : `You've had ${Math.round(totals.calories)} kcal so far. ${
                      totals.proteinG < proteinTarget * 0.5
                        ? `Protein is low — ${Math.round(proteinTarget - totals.proteinG)}g to go!`
                        : 'Keep it up!'
                    }`
                }
              </Text>
            </View>
          </View>
        </Card>

        {/* Meal sections */}
        <Text style={styles.sectionTitle}>{"Today's Meals"}</Text>
        {mealsByType.map(s => (
          <MealSection
            key={s.key}
            title={s.label}
            emoji={s.emoji}
            meals={s.meals}
            onDelete={handleDelete}
            onAddPress={handleAddFood}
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
