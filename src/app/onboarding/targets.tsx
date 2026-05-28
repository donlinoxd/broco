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
    saveUserProfile({
      name:            draft.name,
      ageYears:        draft.ageYears ?? 25,
      gender:          draft.gender ?? 'male',
      heightCm:        draft.heightCm ?? 170,
      currentWeightKg: draft.currentWeightKg ?? 70,
      goalWeightKg:    draft.goalWeightKg ?? 70,
      goalType:        draft.goalType ?? 'maintain',
    })
    saveUserTargets({
      calories: parseInt(calories, 10) || initialCalories,
      proteinG: parseInt(proteinG, 10) || initialMacros.proteinG,
      carbsG:   parseInt(carbsG, 10)   || initialMacros.carbsG,
      fatG:     parseInt(fatG, 10)     || initialMacros.fatG,
    })
    saveLifestyle({
      activityLevel:      draft.activityLevel ?? 'moderate',
      sleepHours:         draft.sleepHours ?? 7,
      ifWindowHours:      draft.ifWindowHours ?? null,
      waterTargetGlasses: draft.waterTargetGlasses ?? 8,
    })
    clearOnboardingDraft()
    router.push('/onboarding/ai-download')
  }

  const goalLabels: Record<string, string> = {
    lose:     '📉 Lose Weight',
    maintain: '⚖️ Stay Healthy',
    gain:     '💪 Build Muscle',
  }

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
                {`Based on your stats, here are your daily targets for ${goalLabels[draft.goalType ?? 'maintain']}. Feel free to adjust them!`}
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
            { label: 'Protein', value: proteinG, setter: setProteinG, color: Colors.protein },
            { label: 'Carbs',   value: carbsG,   setter: setCarbsG,   color: Colors.carbs },
            { label: 'Fat',     value: fatG,      setter: setFatG,     color: Colors.fat },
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
                <Text style={styles.macroUnit}>g</Text>
              </View>
            </View>
          ))}
        </Card>

        <TouchableOpacity style={styles.button} onPress={handleConfirm} activeOpacity={0.85}>
          <Text style={styles.buttonText}>{"These look good! →"}</Text>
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
