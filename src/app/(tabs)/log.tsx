// src/app/(tabs)/log.tsx
import { CameraView, useCameraPermissions } from 'expo-camera'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
import { storage } from '@/lib/storage/index'
import { Colors } from '@/constants/theme'
import type { MealType } from '@/lib/db/schema'
import {
  isModelDownloaded,
  downloadModel,
  loadModel,
  classifyImage,
  areLabelsDownloaded,
  downloadLabels,
  loadLabels,
} from '@/lib/ai/food-model-manager'
import type { Prediction } from '@/lib/ai/food-model-manager'
import type { TensorflowModel } from 'react-native-fast-tflite'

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

function barcodeCacheKey(barcode: string) {
  return `barcode_${barcode}`
}

async function lookupBarcode(barcode: string): Promise<FoodItem | null> {
  const cached = storage.getString(barcodeCacheKey(barcode))
  if (cached) return JSON.parse(cached) as FoodItem
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`)
    const data = await res.json() as {
      status: number
      product?: { product_name?: string; nutriments?: Record<string, number> }
    }
    if (data.status !== 1 || !data.product) return null
    const p = data.product
    const n = p.nutriments ?? {}
    const food: FoodItem = {
      id:                  `barcode_${barcode}`,
      name:                p.product_name ?? `Product ${barcode}`,
      caloriesPer100g:     n['energy-kcal_100g'] ?? n['energy-kcal'] ?? 0,
      proteinPer100g:      n['proteins_100g'] ?? n['proteins'] ?? 0,
      carbsPer100g:        n['carbohydrates_100g'] ?? n['carbohydrates'] ?? 0,
      fatPer100g:          n['fat_100g'] ?? n['fat'] ?? 0,
      defaultPortionGrams: 100,
    }
    storage.set(barcodeCacheKey(barcode), JSON.stringify(food))
    return food
  } catch {
    return null
  }
}

// ─── Confirm Card ─────────────────────────────────────────────────────────────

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
    <View style={cStyles.overlay}>
      <Card style={cStyles.card}>
        <Text style={cStyles.foodName}>{food.name}</Text>
        <Text style={cStyles.per100g}>
          per 100g: {food.caloriesPer100g} kcal · {food.proteinPer100g}g P · {food.carbsPer100g}g C · {food.fatPer100g}g F
        </Text>

        <Text style={cStyles.label}>Portion size (grams)</Text>
        <TextInput
          style={cStyles.portionInput}
          value={portionGrams}
          onChangeText={setPortionGrams}
          keyboardType="decimal-pad"
          selectTextOnFocus
        />

        <View style={cStyles.nutriRow}>
          <View style={cStyles.nutriCell}><Text style={[cStyles.nutriVal, { color: Colors.protein }]}>{nutrients.proteinG}g</Text><Text style={cStyles.nutriLbl}>Protein</Text></View>
          <View style={cStyles.nutriCell}><Text style={[cStyles.nutriVal, { color: Colors.carbs }]}>{nutrients.carbsG}g</Text><Text style={cStyles.nutriLbl}>Carbs</Text></View>
          <View style={cStyles.nutriCell}><Text style={[cStyles.nutriVal, { color: Colors.fat }]}>{nutrients.fatG}g</Text><Text style={cStyles.nutriLbl}>Fat</Text></View>
          <View style={cStyles.nutriCell}><Text style={cStyles.nutriKcal}>{nutrients.calories}</Text><Text style={cStyles.nutriLbl}>kcal</Text></View>
        </View>

        <Text style={cStyles.label}>Meal type</Text>
        <View style={cStyles.mealTypeRow}>
          {MEAL_TYPES.map(mt => (
            <TouchableOpacity
              key={mt.key}
              style={[cStyles.mealChip, mealType === mt.key && cStyles.mealChipSelected]}
              onPress={() => setMealType(mt.key)}
            >
              <Text style={[cStyles.mealChipText, mealType === mt.key && cStyles.mealChipTextSelected]}>
                {mt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={cStyles.btnRow}>
          <TouchableOpacity style={cStyles.cancelBtn} onPress={onCancel}>
            <Text style={cStyles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={cStyles.addBtn} onPress={() => onConfirm(mealType, portion)}>
            <Text style={cStyles.addText}>Add to Log</Text>
          </TouchableOpacity>
        </View>
      </Card>
    </View>
  )
}

const cStyles = StyleSheet.create({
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

// ─── Camera Tab ────────────────────────────────────────────────────────────────

function CameraTab({ onFoodSelected }: { onFoodSelected: (food: FoodItem) => void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const [modelState, setModelState] = useState<'idle' | 'downloading' | 'loading' | 'ready' | 'error'>('idle')
  const [modelError, setModelError] = useState<string>('')
  const [downloadPct, setDownloadPct] = useState(0)
  const [model, setModel] = useState<TensorflowModel | null>(null)
  const [labels, setLabels] = useState<string[]>([])
  const [predictions, setPredictions] = useState<Prediction[] | null>(null)
  const [processing, setProcessing] = useState(false)
  const cameraRef = useRef<import('expo-camera').CameraView>(null)

  function runInitModel() {
    setModelState('loading')
    setModelError('')
    async function initModel() {
      try {
        // Download model if needed
        const downloaded = await isModelDownloaded()
        if (!downloaded) {
          setModelState('downloading')
          await downloadModel(setDownloadPct)
        }
        // Download labels if needed
        const labelsReady = await areLabelsDownloaded()
        if (!labelsReady) {
          await downloadLabels()
        }
        setModelState('loading')
        const [m, l] = await Promise.all([loadModel(), loadLabels()])
        setModel(m)
        setLabels(l)
        setModelState('ready')
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        console.error('[FoodAI] init failed:', msg)
        setModelError(msg)
        setModelState('error')
      }
    }
    void initModel()
  }

  useEffect(() => { runInitModel() }, [])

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

  if (modelState !== 'ready') {
    return (
      <View style={[styles.tabContent, styles.centered]}>
        <Text style={styles.brocoEmoji2}>🥦</Text>
        {modelState === 'downloading' && (
          <>
            <Text style={styles.modelStatusText}>Downloading Food AI...</Text>
            <View style={styles.dlBarTrack}>
              <View style={[styles.dlBarFill, { width: `${Math.round(downloadPct * 100)}%` as any }]} />
            </View>
            <Text style={styles.modelStatusSub}>{Math.round(downloadPct * 100)}% · ~3.5 MB · one-time download</Text>
          </>
        )}
        {modelState === 'loading' && (
          <>
            <ActivityIndicator size="large" color={Colors.brandLight} style={{ marginBottom: 12 }} />
            <Text style={styles.modelStatusText}>Loading Food AI...</Text>
          </>
        )}
        {modelState === 'error' && (
          <>
            <Text style={styles.modelStatusText}>Failed to load model</Text>
            <Text style={styles.modelStatusSub}>{modelError}</Text>
            <TouchableOpacity style={styles.permissionBtn} onPress={runInitModel}>
              <Text style={styles.permissionBtnText}>Retry</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    )
  }

  async function handleSnap() {
    if (!cameraRef.current || processing || !model) return
    setProcessing(true)
    setPredictions(null)
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: false, quality: 0.8 })
      if (!photo) return
      const preds = await classifyImage(model, photo.uri, labels)
      setPredictions(preds)
      const top = preds[0]
      if (top?.food) {
        onFoodSelected(top.food)
      }
    } catch {
      Alert.alert('Error', 'Could not identify food. Try again or use Search.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <View style={styles.tabContent}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      <View style={styles.cameraOverlay} pointerEvents="none">
        <View style={styles.bracketTL} /><View style={styles.bracketTR} />
        <View style={styles.bracketBL} /><View style={styles.bracketBR} />
      </View>
      <View style={styles.camControls}>
        {predictions && (
          <View style={styles.predRow}>
            {predictions.slice(0, 3).map((p, i) => (
              <TouchableOpacity
                key={p.label}
                style={[styles.predChip, i === 0 && styles.predChipTop]}
                onPress={() => p.food && onFoodSelected(p.food)}
              >
                <Text style={styles.predLabel}>{p.label.replace(/_/g, ' ')}</Text>
                <Text style={styles.predPct}>{p.confidence}%</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TouchableOpacity
          style={[styles.snapBtn, processing && styles.snapBtnDisabled]}
          onPress={handleSnap}
          disabled={processing}
          activeOpacity={0.85}
        >
          {processing
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.snapBtnText}>📷 Identify Food</Text>
          }
        </TouchableOpacity>
      </View>
    </View>
  )
}

// ─── Search Tab ────────────────────────────────────────────────────────────────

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
          <Text style={styles.emptyText}>No results for {'"'}{query}{'"'}</Text>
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

// ─── Barcode Tab ───────────────────────────────────────────────────────────────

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
      Alert.alert(
        'Not found',
        `No product found for barcode ${data}. Try searching manually.`,
        [{ text: 'OK', onPress: () => { setScanning(true); lastBarcode.current = '' } }],
      )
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
        <>
          <CameraView
            style={styles.camera}
            facing="back"
            onBarcodeScanned={scanning ? handleBarcode : undefined}
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'qr'] }}
          />
          <View style={styles.cameraOverlay} pointerEvents="none">
            <View style={styles.bracketTL} /><View style={styles.bracketTR} />
            <View style={styles.bracketBL} /><View style={styles.bracketBR} />
          </View>
          <View style={styles.barcodeHint} pointerEvents="none">
            <Text style={styles.barcodeHintText}>Point at a barcode</Text>
          </View>
        </>
      )}
    </View>
  )
}

// ─── Main Log Screen ───────────────────────────────────────────────────────────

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
  container:         { flex: 1, backgroundColor: Colors.pageBg },
  screenTitle:       { fontSize: 20, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 12 },
  tabs:              { flexDirection: 'row', gap: 6 },
  tab:               { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)' },
  tabActive:         { backgroundColor: 'rgba(255,255,255,0.25)' },
  tabText:           { fontSize: 12, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.7)' },
  tabTextActive:     { color: '#fff', fontFamily: 'Roboto_700Bold' },
  body:              { flex: 1 },
  tabContent:        { flex: 1 },
  centered:          { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  camera:            { flex: 1 },
  cameraOverlay:     { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  bracketTL:         { position: 'absolute', top: 32, left: 32, width: 24, height: 24, borderTopWidth: 3, borderLeftWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketTR:         { position: 'absolute', top: 32, right: 32, width: 24, height: 24, borderTopWidth: 3, borderRightWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketBL:         { position: 'absolute', bottom: 80, left: 32, width: 24, height: 24, borderBottomWidth: 3, borderLeftWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  bracketBR:         { position: 'absolute', bottom: 80, right: 32, width: 24, height: 24, borderBottomWidth: 3, borderRightWidth: 3, borderColor: Colors.brandLight, borderRadius: 2 },
  aiHint:            { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', padding: 20, alignItems: 'center' },
  aiHintText:        { fontSize: 16, fontFamily: 'Roboto_700Bold', color: '#fff', marginBottom: 4 },
  aiHintSub:         { fontSize: 13, fontFamily: 'Roboto_400Regular', color: 'rgba(255,255,255,0.7)' },
  searchBar:         { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, margin: 14, paddingHorizontal: 12, paddingVertical: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
  searchIcon:        { fontSize: 16, marginRight: 8 },
  searchInput:       { flex: 1, fontSize: 16, fontFamily: 'Roboto_400Regular', color: Colors.textPrimary },
  clearText:         { fontSize: 14, color: Colors.textMuted, padding: 4 },
  emptyText:         { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, textAlign: 'center' },
  resultRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  resultInfo:        { flex: 1 },
  resultName:        { fontSize: 14, fontFamily: 'Roboto_500Medium', color: Colors.textPrimary },
  resultMeta:        { fontSize: 11, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 2 },
  resultKcal:        { fontSize: 14, fontFamily: 'Roboto_700Bold', color: Colors.brandLight },
  separator:         { height: StyleSheet.hairlineWidth, backgroundColor: '#f0f0f0', marginHorizontal: 14 },
  permissionText:    { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  permissionBtn:     { backgroundColor: Colors.brandLight, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  permissionBtnText: { fontSize: 15, fontFamily: 'Roboto_700Bold', color: '#fff' },
  loadingText:       { fontSize: 14, fontFamily: 'Roboto_400Regular', color: Colors.textSecondary, marginTop: 12 },
  barcodeHint:       { position: 'absolute', bottom: 24, left: 0, right: 0, alignItems: 'center' },
  barcodeHintText:   { fontSize: 14, fontFamily: 'Roboto_500Medium', color: 'rgba(255,255,255,0.85)', backgroundColor: 'rgba(0,0,0,0.4)', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20 },
  brocoEmoji2:       { fontSize: 60, marginBottom: 20 },
  modelStatusText:   { fontSize: 15, fontFamily: 'Roboto_500Medium', color: Colors.textSecondary, textAlign: 'center', marginTop: 8 },
  modelStatusSub:    { fontSize: 12, fontFamily: 'Roboto_400Regular', color: Colors.textMuted, marginTop: 6 },
  dlBarTrack:        { width: 200, height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden', marginTop: 12 },
  dlBarFill:         { height: '100%', backgroundColor: Colors.brandLight, borderRadius: 3 },
  camControls:       { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  predRow:           { flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap', justifyContent: 'center' },
  predChip:          { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  predChipTop:       { backgroundColor: 'rgba(76,175,80,0.3)', borderWidth: 1, borderColor: Colors.brandLight },
  predLabel:         { fontSize: 12, fontFamily: 'Roboto_500Medium', color: '#fff' },
  predPct:           { fontSize: 11, fontFamily: 'Roboto_700Bold', color: 'rgba(255,255,255,0.8)' },
  snapBtn:           { backgroundColor: Colors.brandLight, borderRadius: 30, paddingVertical: 14, paddingHorizontal: 32 },
  snapBtnDisabled:   { opacity: 0.6 },
  snapBtnText:       { fontSize: 16, fontFamily: 'Roboto_700Bold', color: '#fff' },
})
