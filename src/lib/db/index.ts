import { openDatabaseSync } from 'expo-sqlite'
import { drizzle } from 'drizzle-orm/expo-sqlite'
import * as schema from './schema'

const sqlite = openDatabaseSync('broco.db', { enableChangeListener: true })

// Create tables on first launch. CREATE TABLE IF NOT EXISTS is idempotent.
sqlite.execSync(`
    CREATE TABLE IF NOT EXISTS meal_entries (
        id           INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        logged_date  TEXT    NOT NULL,
        meal_type    TEXT    NOT NULL,
        food_name    TEXT    NOT NULL,
        calories     REAL    NOT NULL,
        protein_g    REAL    NOT NULL,
        carbs_g      REAL    NOT NULL,
        fat_g        REAL    NOT NULL,
        portion_grams REAL   NOT NULL,
        created_at   INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS weight_entries (
        id           INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        logged_date  TEXT    NOT NULL,
        weight_kg    REAL    NOT NULL,
        created_at   INTEGER NOT NULL
    );
`)

export const db = drizzle(sqlite, { schema })
