import { appSchema, tableSchema } from '@nozbe/watermelondb'

export const dbSchema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'meal_entries',
      columns: [
        { name: 'logged_date', type: 'string' },   // 'YYYY-MM-DD'
        { name: 'meal_type', type: 'string' },     // 'breakfast'|'lunch'|'dinner'|'snack'
        { name: 'food_name', type: 'string' },
        { name: 'calories', type: 'number' },
        { name: 'protein_g', type: 'number' },
        { name: 'carbs_g', type: 'number' },
        { name: 'fat_g', type: 'number' },
        { name: 'portion_grams', type: 'number' },
        { name: 'created_at', type: 'number' },    // epoch ms
      ],
    }),
    tableSchema({
      name: 'weight_entries',
      columns: [
        { name: 'logged_date', type: 'string' },   // 'YYYY-MM-DD'
        { name: 'weight_kg', type: 'number' },
        { name: 'created_at', type: 'number' },    // epoch ms
      ],
    }),
  ],
})
