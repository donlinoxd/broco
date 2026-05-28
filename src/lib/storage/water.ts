import { storage } from './index'

function waterKey(date: string): string {
  return `water_${date}`
}

export function getWaterCount(date: string): number {
  const val = storage.getString(waterKey(date))
  return val ? parseInt(val, 10) : 0
}

export function setWaterCount(date: string, count: number): void {
  storage.set(waterKey(date), count.toString())
}

export function incrementWater(date: string): number {
  const next = getWaterCount(date) + 1
  setWaterCount(date, next)
  return next
}

export function decrementWater(date: string): number {
  const next = Math.max(0, getWaterCount(date) - 1)
  setWaterCount(date, next)
  return next
}
