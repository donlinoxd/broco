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
        <Text style={styles.sectionLabel}>{"What's your goal?"}</Text>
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
