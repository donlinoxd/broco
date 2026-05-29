# Broco — Plan 3B: Food101 Camera Recognition

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Camera tab stub with real on-device food recognition. The Google AIY Food Classifier V1 (~3.5MB TFLite) is downloaded on first Camera tab open, then used to identify food from a photo and pre-fill the confirm card with nutrition data.

**Architecture:** On first Camera tab visit, the model is downloaded from TFHub and saved to `FileSystem.documentDirectory`. A "Snap" button captures a still photo, `expo-image-manipulator` resizes it to 224×224, `jpeg-js` decodes the JPEG pixels to a `Float32Array`, and `react-native-fast-tflite` runs inference. The top prediction is matched to our bundled food database by label name.

**Tech Stack:** react-native-fast-tflite (new install), expo-image-manipulator (new install), jpeg-js (new install), expo-file-system (already in Expo), expo-camera (existing)

---

## File Map

```
src/lib/ai/
  food-model-manager.ts         CREATE — download, load, run inference
  food-labels.ts                CREATE — 101 Food101 class labels + name→FoodItem matcher
src/app/(tabs)/log.tsx          MODIFY — replace CameraTab stub with full AI flow
```

---

## Task 1: AI Model Manager + Labels (TDD)

**Files:**
- Create: `src/lib/ai/food-labels.ts`
- Create: `src/lib/ai/food-model-manager.ts`
- Create: `src/lib/ai/food-labels.test.ts`

- [ ] **Step 1: Install required packages**

```bash
npx expo install expo-image-manipulator
npm install react-native-fast-tflite jpeg-js
npm install --save-dev @types/jpeg-js --legacy-peer-deps
```

- [ ] **Step 2: Write failing tests for label matching**

```ts
// src/lib/ai/food-labels.test.ts
import { describe, it, expect } from '@jest/globals'
import { FOOD101_LABELS, labelToFoodItem } from './food-labels'

describe('FOOD101_LABELS', () => {
  it('has exactly 101 entries', () => {
    expect(FOOD101_LABELS.length).toBe(101)
  })

  it('all entries are non-empty strings', () => {
    FOOD101_LABELS.forEach(label => {
      expect(typeof label).toBe('string')
      expect(label.length).toBeGreaterThan(0)
    })
  })
})

describe('labelToFoodItem', () => {
  it('returns a food item for known labels', () => {
    const result = labelToFoodItem('fried_rice')
    expect(result).not.toBeNull()
    expect(result!.caloriesPer100g).toBeGreaterThan(0)
  })

  it('returns null for unknown label', () => {
    expect(labelToFoodItem('xyz_unknown_food_xyz')).toBeNull()
  })

  it('returns a food item for chicken', () => {
    const result = labelToFoodItem('chicken_curry')
    expect(result).not.toBeNull()
  })
})
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
npx jest src/lib/ai/food-labels.test.ts --no-coverage
```

Expected: `Cannot find module './food-labels'`

- [ ] **Step 4: Create food-labels.ts**

```ts
// src/lib/ai/food-labels.ts
import { COMMON_FOODS } from '@/lib/foods/common-foods'
import type { FoodItem } from '@/lib/foods/common-foods'

// Food101 dataset — 101 classes in alphabetical order
// These map 1:1 to model output indices 0–100
export const FOOD101_LABELS: string[] = [
  'apple_pie', 'baby_back_ribs', 'baklava', 'beef_carpaccio', 'beef_tartare',
  'beet_salad', 'beignets', 'bibimbap', 'bread_pudding', 'bruschetta',
  'caesar_salad', 'cannoli', 'caprese_salad', 'carrot_cake', 'ceviche',
  'cheese_plate', 'cheesecake', 'chicken_curry', 'chicken_quesadilla', 'chicken_wings',
  'chocolate_cake', 'chocolate_mousse', 'churros', 'clam_chowder', 'club_sandwich',
  'crab_cakes', 'creme_brulee', 'croque_madame', 'cup_cakes', 'deviled_eggs',
  'donuts', 'dumplings', 'edamame', 'eggs_benedict', 'escargots',
  'falafel', 'filet_mignon', 'fish_and_chips', 'foie_gras', 'french_fries',
  'french_onion_soup', 'french_toast', 'fried_calamari', 'fried_rice', 'frozen_yogurt',
  'garlic_bread', 'gnocchi', 'greek_salad', 'grilled_cheese_sandwich', 'grilled_salmon',
  'guacamole', 'gyoza', 'hamburger', 'hot_and_sour_soup', 'hot_dog',
  'huevos_rancheros', 'hummus', 'ice_cream', 'lasagna', 'lobster_bisque',
  'lobster_roll_sandwich', 'macaroni_and_cheese', 'macarons', 'miso_soup', 'mussels',
  'nachos', 'omelette', 'onion_rings', 'oysters', 'pad_thai',
  'paella', 'pancakes', 'panna_cotta', 'peking_duck', 'pho',
  'pizza', 'pork_chop', 'poutine', 'prime_rib', 'pulled_pork_sandwich',
  'ramen', 'ravioli', 'red_velvet_cake', 'risotto', 'samosa',
  'sashimi', 'scallops', 'seaweed_salad', 'shrimp_and_grits', 'spaghetti_bolognese',
  'spaghetti_carbonara', 'spring_rolls', 'steak', 'strawberry_shortcake', 'sushi',
  'tacos', 'takoyaki', 'tiramisu', 'tuna_tartare', 'waffles',
]

// Keyword → food database ID mapping for known Food101 labels
const LABEL_TO_FOOD_ID: Record<string, string> = {
  fried_rice:          'rice_white',
  grilled_salmon:      'salmon',
  hamburger:           'beef_ground',
  hot_dog:             'pork_tenderloin',
  sashimi:             'salmon',
  sushi:               'rice_white',
  steak:               'beef_steak',
  chicken_curry:       'chicken_breast',
  chicken_wings:       'chicken_thigh',
  chicken_quesadilla:  'chicken_breast',
  omelette:            'egg_whole',
  eggs_benedict:       'egg_whole',
  french_toast:        'egg_whole',
  pancakes:            'oats',
  waffles:             'oats',
  edamame:             'lentils',
  hummus:              'chickpeas',
  falafel:             'chickpeas',
  guacamole:           'avocado',
  caesar_salad:        'spinach',
  greek_salad:         'tomato',
  caprese_salad:       'tomato',
  pho:                 'pasta_cooked',
  ramen:               'pasta_cooked',
  pad_thai:            'pasta_cooked',
  spaghetti_bolognese: 'pasta_cooked',
  spaghetti_carbonara: 'pasta_cooked',
  lasagna:             'pasta_cooked',
  macaroni_and_cheese: 'pasta_cooked',
  ravioli:             'pasta_cooked',
  gnocchi:             'potato_baked',
  french_fries:        'potato_baked',
  frozen_yogurt:       'greek_yogurt',
  ice_cream:           'milk_whole',
  cheesecake:          'cottage_cheese',
  tiramisu:            'cottage_cheese',
  panna_cotta:         'milk_whole',
  risotto:             'rice_white',
  bibimbap:            'rice_white',
  paella:              'rice_white',
  peking_duck:         'chicken_thigh',
  gyoza:               'pork_tenderloin',
  dumplings:           'pork_tenderloin',
  spring_rolls:        'pork_tenderloin',
  samosa:              'potato_baked',
  takoyaki:            'shrimp',
  crab_cakes:          'shrimp',
  scallops:            'shrimp',
  lobster_bisque:      'shrimp',
  shrimp_and_grits:    'shrimp',
  mussels:             'shrimp',
  oysters:             'shrimp',
  tuna_tartare:        'tuna_canned',
  beef_carpaccio:      'beef_steak',
  beef_tartare:        'beef_steak',
  filet_mignon:        'beef_steak',
  prime_rib:           'beef_steak',
  pork_chop:           'pork_tenderloin',
  pulled_pork_sandwich:'pork_tenderloin',
  baby_back_ribs:      'pork_tenderloin',
}

/** Map a Food101 label string to a FoodItem from the bundled database. Returns null if no match. */
export function labelToFoodItem(label: string): FoodItem | null {
  const foodId = LABEL_TO_FOOD_ID[label]
  if (foodId) {
    return COMMON_FOODS.find(f => f.id === foodId) ?? null
  }
  // Fallback: try partial name match
  const keyword = label.replace(/_/g, ' ').toLowerCase()
  return COMMON_FOODS.find(f => f.name.toLowerCase().includes(keyword)) ?? null
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
npx jest src/lib/ai/food-labels.test.ts --no-coverage
```

Expected: 5 tests passing.

- [ ] **Step 6: Create food-model-manager.ts**

```ts
// src/lib/ai/food-model-manager.ts
import * as FileSystem from 'expo-file-system'
import * as ImageManipulator from 'expo-image-manipulator'
import { loadTensorflowModel } from 'react-native-fast-tflite'
import type { TensorflowModel } from 'react-native-fast-tflite'
import { FOOD101_LABELS, labelToFoodItem } from './food-labels'
import type { FoodItem } from '@/lib/foods/common-foods'

const MODEL_URL = 'https://storage.googleapis.com/tfhub-lite-models/google/lite-model/aiy/vision/classifier/food_V1/1.tflite'
const MODEL_FILENAME = 'food_model_v1.tflite'
const INPUT_SIZE = 224

function modelPath(): string {
  return FileSystem.documentDirectory + MODEL_FILENAME
}

export async function isModelDownloaded(): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(modelPath())
  return info.exists
}

export async function downloadModel(
  onProgress?: (pct: number) => void,
): Promise<void> {
  const callback = onProgress
    ? ({ totalBytesWritten, totalBytesExpectedToWrite }: FileSystem.DownloadProgressData) => {
        if (totalBytesExpectedToWrite > 0) {
          onProgress(totalBytesWritten / totalBytesExpectedToWrite)
        }
      }
    : undefined

  const downloadResumable = FileSystem.createDownloadResumable(
    MODEL_URL,
    modelPath(),
    {},
    callback,
  )
  await downloadResumable.downloadAsync()
}

export async function loadModel(): Promise<TensorflowModel> {
  return loadTensorflowModel({ url: `file://${modelPath()}` })
}

export type Prediction = {
  label: string
  confidence: number
  food: FoodItem | null
}

/**
 * Run inference on a photo URI. Returns top-3 predictions.
 * The image is resized to 224×224 and decoded before inference.
 */
export async function classifyImage(
  model: TensorflowModel,
  imageUri: string,
): Promise<Prediction[]> {
  // 1. Resize to 224×224
  const resized = await ImageManipulator.manipulateAsync(
    imageUri,
    [{ resize: { width: INPUT_SIZE, height: INPUT_SIZE } }],
    { compress: 1, format: ImageManipulator.SaveFormat.JPEG, base64: true },
  )

  if (!resized.base64) throw new Error('Failed to get base64 from image')

  // 2. Decode JPEG base64 → Uint8Array
  const binaryStr = atob(resized.base64)
  const rawBytes = new Uint8Array(binaryStr.length)
  for (let i = 0; i < binaryStr.length; i++) {
    rawBytes[i] = binaryStr.charCodeAt(i)
  }

  // 3. Decode JPEG pixels with jpeg-js
  const jpeg = await import('jpeg-js')
  const { data: rgba, width, height } = jpeg.decode(rawBytes.buffer as ArrayBuffer, {
    useTArray: true,
    formatAsRGBA: true,
  })

  // 4. Convert RGBA → normalized Float32Array [1, H, W, 3] in [0, 1]
  const inputSize = width * height * 3
  const input = new Float32Array(inputSize)
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    input[j]     = (rgba[i]! as number) / 255      // R
    input[j + 1] = (rgba[i + 1]! as number) / 255  // G
    input[j + 2] = (rgba[i + 2]! as number) / 255  // B
    // skip A channel
  }

  // 5. Run inference
  const outputs = model.runSync([input.buffer])
  const scores = new Float32Array(outputs[0] as ArrayBuffer)

  // 6. Get top-3 predictions
  const indexed = Array.from(scores).map((score, idx) => ({ score, idx }))
  indexed.sort((a, b) => b.score - a.score)
  const top3 = indexed.slice(0, 3)

  return top3.map(({ score, idx }) => {
    const label = FOOD101_LABELS[idx] ?? `unknown_${idx}`
    return {
      label,
      confidence: Math.round(score * 100),
      food: labelToFoodItem(label),
    }
  })
}
```

- [ ] **Step 7: Run all tests — expect 40 passing**

```bash
npx jest --no-coverage
```

Expected: 40 tests (35 existing + 5 food-labels).

- [ ] **Step 8: Commit**

```bash
git add src/lib/ai/
git commit -m "feat: Food101 model manager — download, label mapping, inference pipeline"
```

---

## Task 2: Camera Tab — Full AI Flow

**Files:**
- Modify: `src/app/(tabs)/log.tsx` — replace `CameraTab` stub with full AI camera

- [ ] **Step 1: Replace CameraTab in log.tsx**

Find the existing `CameraTab` component (the stub that shows "🥦 Food AI coming soon") and replace it with:

```tsx
// Replace the CameraTab function entirely:
function CameraTab({ onFoodSelected }: { onFoodSelected: (food: FoodItem) => void }) {
  const [permission, requestPermission] = useCameraPermissions()
  const [modelState, setModelState] = useState<'idle' | 'downloading' | 'loading' | 'ready' | 'error'>('idle')
  const [downloadPct, setDownloadPct] = useState(0)
  const [model, setModel] = useState<import('react-native-fast-tflite').TensorflowModel | null>(null)
  const [predictions, setPredictions] = useState<import('@/lib/ai/food-model-manager').Prediction[] | null>(null)
  const [processing, setProcessing] = useState(false)
  const cameraRef = useRef<import('expo-camera').CameraView>(null)

  // Initialize model on mount
  useEffect(() => {
    async function initModel() {
      try {
        setModelState('loading')
        const downloaded = await isModelDownloaded()
        if (!downloaded) {
          setModelState('downloading')
          await downloadModel(setDownloadPct)
        }
        setModelState('loading')
        const m = await loadModel()
        setModel(m)
        setModelState('ready')
      } catch (e) {
        setModelState('error')
      }
    }
    initModel()
  }, [])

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

  // Model not ready yet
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
          <Text style={styles.modelStatusText}>Failed to load model. Check your internet connection and try again.</Text>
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
      const preds = await classifyImage(model, photo.uri)
      setPredictions(preds)
      // Auto-select top prediction if it has a known food
      const top = preds[0]
      if (top?.food) {
        onFoodSelected(top.food)
      }
    } catch (e) {
      Alert.alert('Error', 'Could not identify food. Try again or use Search.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <View style={styles.tabContent}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        <View style={styles.bracketTL} /><View style={styles.bracketTR} />
        <View style={styles.bracketBL} /><View style={styles.bracketBR} />
      </CameraView>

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
```

- [ ] **Step 2: Add required imports at top of log.tsx**

Add these imports after the existing ones:
```tsx
import { useEffect, useRef } from 'react'
import {
  isModelDownloaded,
  downloadModel,
  loadModel,
  classifyImage,
} from '@/lib/ai/food-model-manager'
import type { Prediction } from '@/lib/ai/food-model-manager'
```

Note: `useRef` and `useEffect` may already be imported — check for duplicates and merge if so.

- [ ] **Step 3: Add new styles to the styles StyleSheet in log.tsx**

Add these entries inside the existing `StyleSheet.create({...})`:
```ts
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
  snapBtn:           { backgroundColor: Colors.brandLight, borderRadius: 30, paddingVertical: 14, paddingHorizontal: 32, flexDirection: 'row', alignItems: 'center', gap: 8 },
  snapBtnDisabled:   { opacity: 0.6 },
  snapBtnText:       { fontSize: 16, fontFamily: 'Roboto_700Bold', color: '#fff' },
```

- [ ] **Step 4: Run all tests — confirm 40 still passing**

```bash
npx jest --no-coverage
```

- [ ] **Step 5: Commit**

```bash
git add src/app/(tabs)/log.tsx
git commit -m "feat: Camera tab with Food101 AI — auto-download model, snap-to-identify flow"
```

---

## Plan 3B Complete

After both tasks:
- ✅ Google AIY Food Classifier V1 (~3.5MB) downloads once on first Camera tab open
- ✅ Download progress shown with a progress bar
- ✅ Snap photo → resize 224×224 → TFLite inference → top-3 predictions shown
- ✅ Auto-selects top prediction if it maps to a known food → shows ConfirmCard
- ✅ User can tap alternative predictions if top was wrong
- ✅ Food101 → common-foods.ts mapping covers 30+ common dishes
- ✅ 40 tests passing

**Next:** Plan 4 — AI Coach (Qwen2.5-3B download, llama.rn, Coach screen chat UI)
