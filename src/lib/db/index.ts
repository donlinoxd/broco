import { Database } from '@nozbe/watermelondb'
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite'
import { dbSchema } from './schema'
import { MealEntry } from './models/MealEntry'
import { WeightEntry } from './models/WeightEntry'

const adapter = new SQLiteAdapter({
  schema: dbSchema,
  dbName: 'broco',
  jsi: true,        // uses JSI for best performance on Android
  onSetUpError: (error) => {
    console.error('WatermelonDB setup error:', error)
  },
})

export const database = new Database({
  adapter,
  modelClasses: [MealEntry, WeightEntry],
})

export { MealEntry, WeightEntry }
