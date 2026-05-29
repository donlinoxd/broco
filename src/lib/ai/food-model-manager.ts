import * as FileSystem from 'expo-file-system/legacy'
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
  // documentDirectory already includes 'file://' — pass it directly
  // Second arg is delegates array — empty means use default CPU delegate
  return loadTensorflowModel({ url: modelPath() }, [])
}

export type Prediction = {
  label: string
  confidence: number
  food: FoodItem | null
}

/**
 * Run inference on a photo URI. Returns top-3 predictions.
 */
export async function classifyImage(
  model: TensorflowModel,
  imageUri: string,
): Promise<Prediction[]> {
  // 1. Resize to 224×224 and get base64
  const resized = await ImageManipulator.manipulateAsync(
    imageUri,
    [{ resize: { width: INPUT_SIZE, height: INPUT_SIZE } }],
    { compress: 1, format: ImageManipulator.SaveFormat.JPEG, base64: true },
  )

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

  // 6. Get top-3 predictions by score
  const indexed = Array.from(scores).map((score, idx) => ({ score, idx }))
  indexed.sort((a, b) => b.score - a.score)

  return indexed.slice(0, 3).map(({ score, idx }) => {
    const label = FOOD101_LABELS[idx] ?? `unknown_${idx}`
    return {
      label,
      confidence: Math.round(score * 100),
      food: labelToFoodItem(label),
    }
  })
}
