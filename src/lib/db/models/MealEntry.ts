import { Model } from '@nozbe/watermelondb'
import { field, readonly, date } from '@nozbe/watermelondb/decorators'

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export class MealEntry extends Model {
  static table = 'meal_entries'

  @field('logged_date') loggedDate!: string
  @field('meal_type') mealType!: MealType
  @field('food_name') foodName!: string
  @field('calories') calories!: number
  @field('protein_g') proteinG!: number
  @field('carbs_g') carbsG!: number
  @field('fat_g') fatG!: number
  @field('portion_grams') portionGrams!: number
  @readonly @date('created_at') createdAt!: Date
}
