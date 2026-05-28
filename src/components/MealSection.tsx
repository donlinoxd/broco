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
