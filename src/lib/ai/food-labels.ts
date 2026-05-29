import { COMMON_FOODS } from '@/lib/foods/common-foods'
import type { FoodItem } from '@/lib/foods/common-foods'

// FOOD101_LABELS is kept for reference only — the app now uses the
// dynamically downloaded AIY label CSV (2024 classes, plain English names).
export const FOOD101_LABELS: string[] = [
  'apple_pie', 'baby_back_ribs', 'baklava', 'beef_carpaccio', 'beef_tartare',
  'beet_salad', 'beignets', 'bibimbap', 'bread_pudding', 'bruschetta',
  'breakfast_burrito', 'caesar_salad', 'cannoli', 'caprese_salad', 'carrot_cake', 'ceviche',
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

// Keywords from AIY plain-English labels → food database ID
// AIY labels look like: "Fried rice", "Grilled salmon", "Hamburger"
const KEYWORD_TO_FOOD_ID: Record<string, string> = {
  'rice':        'rice_white',
  'salmon':      'salmon',
  'tuna':        'tuna_canned',
  'shrimp':      'shrimp',
  'chicken':     'chicken_breast',
  'beef':        'beef_steak',
  'steak':       'beef_steak',
  'burger':      'beef_ground',
  'hamburger':   'beef_ground',
  'hot dog':     'pork_tenderloin',
  'pork':        'pork_tenderloin',
  'pasta':       'pasta_cooked',
  'spaghetti':   'pasta_cooked',
  'noodle':      'pasta_cooked',
  'ramen':       'pasta_cooked',
  'lasagna':     'pasta_cooked',
  'macaroni':    'pasta_cooked',
  'egg':         'egg_whole',
  'omelette':    'egg_whole',
  'omelet':      'egg_whole',
  'pancake':     'oats',
  'waffle':      'oats',
  'oat':         'oats',
  'yogurt':      'greek_yogurt',
  'cottage':     'cottage_cheese',
  'avocado':     'avocado',
  'guacamole':   'avocado',
  'broccoli':    'broccoli',
  'spinach':     'spinach',
  'tomato':      'tomato',
  'carrot':      'carrot',
  'potato':      'potato_baked',
  'fries':       'potato_baked',
  'sweet potato':'sweet_potato',
  'banana':      'banana',
  'apple':       'apple',
  'orange':      'orange',
  'strawberry':  'strawberries',
  'blueberry':   'blueberries',
  'almond':      'almonds',
  'walnut':      'walnuts',
  'cashew':      'cashews',
  'peanut':      'peanut_butter',
  'hummus':      'chickpeas',
  'falafel':     'chickpeas',
  'lentil':      'lentils',
  'bean':        'black_beans',
  'tofu':        'tofu',
  'sushi':       'rice_white',
  'sashimi':     'salmon',
  'tempura':     'shrimp',
  'gyoza':       'pork_tenderloin',
  'dumpling':    'pork_tenderloin',
  'spring roll': 'pork_tenderloin',
  'milk':        'milk_whole',
  'cheese':      'cheddar',
  'mozzarella':  'mozzarella',
  'quinoa':      'quinoa',
  'corn':        'corn',
  'bread':       'bread_white',
}

/**
 * Map an AIY label string (plain English, e.g. "Grilled salmon") to a FoodItem.
 * Returns null if no match in our bundled database.
 */
export function labelToFoodItem(label: string): FoodItem | null {
  const needle = label.toLowerCase().trim()

  // 1. Try keyword map (longest match first to avoid "beef" matching "beef steak" incorrectly)
  const sortedKeywords = Object.keys(KEYWORD_TO_FOOD_ID).sort((a, b) => b.length - a.length)
  for (const kw of sortedKeywords) {
    if (needle.includes(kw)) {
      const foodId = KEYWORD_TO_FOOD_ID[kw]!
      const food = COMMON_FOODS.find(f => f.id === foodId)
      if (food) return food
    }
  }

  // 2. Fallback: partial name match against COMMON_FOODS
  return (
    COMMON_FOODS.find(f =>
      f.name.toLowerCase().split(' (')[0]!.split(' ').some(word =>
        word.length > 3 && needle.includes(word),
      ),
    ) ?? null
  )
}
