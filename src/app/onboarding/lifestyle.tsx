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
  { key: 'sedentary',   label: 'Sedentary',         emoji: '🪑', description: 'Desk job, little to no exercise' },
  { key: 'light',       label: 'Lightly Active',    emoji: '🚶', description: 'Light exercise 1–3 days/week' },
  { key: 'moderate',    label: 'Moderately Active', emoji: '🏃', description: 'Moderate exercise 3–5 days/week' },
  { key: 'very_active', label: 'Very Active',        emoji: '⚡', description: 'Hard exercise 6–7 days/week' },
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
