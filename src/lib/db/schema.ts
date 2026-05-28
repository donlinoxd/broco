import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export const mealEntries = sqliteTable('meal_entries', {
    id:           integer('id').primaryKey({ autoIncrement: true }),
    loggedDate:   text('logged_date').notNull(),   // 'YYYY-MM-DD'
    mealType:     text('meal_type').notNull(),      // MealType union
    foodName:     text('food_name').notNull(),
    calories:     real('calories').notNull(),
    proteinG:     real('protein_g').notNull(),
    carbsG:       real('carbs_g').notNull(),
    fatG:         real('fat_g').notNull(),
    portionGrams: real('portion_grams').notNull(),
    createdAt:    integer('created_at').notNull(),  // epoch ms
})

export const weightEntries = sqliteTable('weight_entries', {
    id:         integer('id').primaryKey({ autoIncrement: true }),
    loggedDate: text('logged_date').notNull(),      // 'YYYY-MM-DD'
    weightKg:   real('weight_kg').notNull(),
    createdAt:  integer('created_at').notNull(),    // epoch ms
})
