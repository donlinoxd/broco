import { Model } from '@nozbe/watermelondb'
import { field, readonly, date } from '@nozbe/watermelondb/decorators'

export class WeightEntry extends Model {
  static table = 'weight_entries'

  @field('logged_date') loggedDate!: string
  @field('weight_kg') weightKg!: number
  @readonly @date('created_at') createdAt!: Date
}
