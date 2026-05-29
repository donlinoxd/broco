import * as FileSystem from 'expo-file-system/legacy'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import { loadTensorflowModel } from 'react-native-fast-tflite'
import type { TensorflowModel } from 'react-native-fast-tflite'
import { labelToFoodItem } from './food-labels'
import type { FoodItem } from '@/lib/foods/common-foods'

// TFHub food_V1 URL moved to Kaggle (auth-required) in 2024.
// For dev/testing, manually place the model using ADB:
//   adb push model.tflite /data/local/tmp/food_model_v1.tflite
//   adb shell chmod 644 /data/local/tmp/food_model_v1.tflite
//   adb shell run-as com.anonymous.broco cp /data/local/tmp/food_model_v1.tflite /data/user/0/com.anonymous.broco/files/food_model_v1.tflite
// Download from: https://www.kaggle.com/models/google/aiy/tfLite/vision-classifier-food-v1/1
const MODEL_URL = 'https://storage.googleapis.com/tfhub-lite-models/google/lite-model/aiy/vision/classifier/food_V1/1.tflite'
const LABELS_URL = 'https://www.gstatic.com/aihub/tfhub/labelmaps/aiy_food_V1_labelmap.csv'

const MODEL_FILENAME = 'food_model_v1.tflite'
const LABELS_FILENAME = 'food_labels_v1.csv'
const INPUT_SIZE = 224
const MIN_MODEL_SIZE_BYTES = 100_000

function docDir(): string {
  const base = FileSystem.documentDirectory
  if (!base) throw new Error('FileSystem.documentDirectory is null')
  return base
}

function modelPath() { return docDir() + MODEL_FILENAME }
function labelsPath() { return docDir() + LABELS_FILENAME }

// ─── Model ────────────────────────────────────────────────────────────────────

export async function isModelDownloaded(): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(modelPath())
    if (!info.exists) return false
    const size = (info as any).size as number | undefined
    return size !== undefined ? size > MIN_MODEL_SIZE_BYTES : true
  } catch {
    return false
  }
}

export async function downloadModel(onProgress?: (pct: number) => void): Promise<void> {
  const path = modelPath()
  console.log('[FoodAI] Downloading model to:', path)
  const info = await FileSystem.getInfoAsync(path)
  if (info.exists) await FileSystem.deleteAsync(path, { idempotent: true })

  const dl = FileSystem.createDownloadResumable(MODEL_URL, path, {},
    onProgress
      ? ({ totalBytesWritten, totalBytesExpectedToWrite }: FileSystem.DownloadProgressData) => {
          if (totalBytesExpectedToWrite > 0) onProgress(totalBytesWritten / totalBytesExpectedToWrite)
        }
      : undefined,
  )
  const result = await dl.downloadAsync()
  console.log('[FoodAI] Model download result:', result?.status)
  if (!result || result.status !== 200) {
    await FileSystem.deleteAsync(path, { idempotent: true })
    throw new Error(`Model download failed with status ${result?.status ?? 'unknown'}`)
  }
}

export async function loadModel(): Promise<TensorflowModel> {
  const url = modelPath()
  console.log('[FoodAI] Loading model from:', url)
  const model = await loadTensorflowModel({ url }, [])
  console.log('[FoodAI] Model loaded. Outputs:', model.outputs)
  return model
}

// ─── Labels ───────────────────────────────────────────────────────────────────

export async function areLabelsDownloaded(): Promise<boolean> {
  try {
    const info = await FileSystem.getInfoAsync(labelsPath())
    return info.exists && ((info as any).size ?? 0) > 1000
  } catch {
    return false
  }
}

export async function downloadLabels(): Promise<void> {
  const path = labelsPath()
  console.log('[FoodAI] Downloading labels to:', path)
  const info = await FileSystem.getInfoAsync(path)
  if (info.exists) await FileSystem.deleteAsync(path, { idempotent: true })

  const dl = FileSystem.createDownloadResumable(LABELS_URL, path, {})
  const result = await dl.downloadAsync()
  console.log('[FoodAI] Labels download result:', result?.status)
  if (!result || result.status !== 200) {
    await FileSystem.deleteAsync(path, { idempotent: true })
    throw new Error(`Labels download failed with status ${result?.status ?? 'unknown'}`)
  }
}

/** Parse the downloaded CSV into an index-keyed string array. */
export async function loadLabels(): Promise<string[]> {
  const csv = await FileSystem.readAsStringAsync(labelsPath())
  const labels: string[] = []
  for (const line of csv.split('\n')) {
    const commaIdx = line.indexOf(',')
    if (commaIdx === -1) continue
    const id = parseInt(line.substring(0, commaIdx).trim(), 10)
    const name = line.substring(commaIdx + 1).trim()
    if (!isNaN(id) && name && name !== 'name') {
      labels[id] = name
    }
  }
  console.log('[FoodAI] Loaded', labels.filter(Boolean).length, 'labels')
  return labels
}

// ─── Inference ────────────────────────────────────────────────────────────────

export type Prediction = {
  label: string
  confidence: number
  food: FoodItem | null
}

/**
 * Run inference on a photo URI using the loaded model and labels.
 * Returns top-3 predictions.
 */
export async function classifyImage(
  model: TensorflowModel,
  imageUri: string,
  labels: string[],
): Promise<Prediction[]> {
  // 1. Resize to 224×224 and save as JPEG with base64
  const imageRef = await ImageManipulator
    .manipulate(imageUri)
    .resize({ width: INPUT_SIZE, height: INPUT_SIZE })
    .renderAsync()
  const resized = await imageRef.saveAsync({ format: SaveFormat.JPEG, base64: true })

  if (!resized.base64) throw new Error('Failed to get base64 from image')

  // 2. Decode base64 → Uint8Array
  const binaryStr = atob(resized.base64)
  const rawBytes = new Uint8Array(binaryStr.length)
  for (let i = 0; i < binaryStr.length; i++) {
    rawBytes[i] = binaryStr.charCodeAt(i)
  }

  // 3. Decode JPEG → RGBA pixels
  const jpeg = await import('jpeg-js')
  const { data: rgba, width, height } = jpeg.decode(rawBytes.buffer as ArrayBuffer, {
    useTArray: true,
    formatAsRGBA: true,
  })

  // 4. RGBA → normalized Float32Array [H*W*3] in range [0, 1]
  const input = new Float32Array(width * height * 3)
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    input[j]     = (rgba[i]! as number) / 255
    input[j + 1] = (rgba[i + 1]! as number) / 255
    input[j + 2] = (rgba[i + 2]! as number) / 255
  }

  // 5. Run inference
  const outputs = model.runSync([input.buffer])
  const scores = new Float32Array(outputs[0] as ArrayBuffer)

  // 6. Get top-3 predictions — skip background (index 0)
  const indexed = Array.from(scores)
    .map((score, idx) => ({ score, idx }))
    .filter(({ idx }) => idx !== 0)
  indexed.sort((a, b) => b.score - a.score)

  return indexed.slice(0, 3).map(({ score, idx }) => {
    const label = labels[idx] ?? `class_${idx}`
    return {
      label,
      confidence: Math.round(score * 100),
      food: labelToFoodItem(label),
    }
  })
}
