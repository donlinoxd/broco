import { COMMON_FOODS } from '@/lib/foods/common-foods'
import type { FoodItem } from '@/lib/foods/common-foods'

// Food101 dataset — 101 classes in alphabetical order
// These map 1:1 to model output indices 0–100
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

// Keyword → food database ID mapping for known Food101 labels
const LABEL_TO_FOOD_ID: Record<string, string> = {
  fried_rice:          'rice_white',
  grilled_salmon:      'salmon',
  hamburger:           'beef_ground',
  hot_dog:             'pork_tenderloin',
  sashimi:             'salmon',
  sushi:               'rice_white',
  steak:               'beef_steak',
  chicken_curry:       'chicken_breast',
  chicken_wings:       'chicken_thigh',
  chicken_quesadilla:  'chicken_breast',
  omelette:            'egg_whole',
  eggs_benedict:       'egg_whole',
  french_toast:        'egg_whole',
  pancakes:            'oats',
  waffles:             'oats',
  edamame:             'lentils',
  hummus:              'chickpeas',
  falafel:             'chickpeas',
  guacamole:           'avocado',
  caesar_salad:        'spinach',
  greek_salad:         'tomato',
  caprese_salad:       'tomato',
  pho:                 'pasta_cooked',
  ramen:               'pasta_cooked',
  pad_thai:            'pasta_cooked',
  spaghetti_bolognese: 'pasta_cooked',
  spaghetti_carbonara: 'pasta_cooked',
  lasagna:             'pasta_cooked',
  macaroni_and_cheese: 'pasta_cooked',
  ravioli:             'pasta_cooked',
  gnocchi:             'potato_baked',
  french_fries:        'potato_baked',
  frozen_yogurt:       'greek_yogurt',
  ice_cream:           'milk_whole',
  cheesecake:          'cottage_cheese',
  tiramisu:            'cottage_cheese',
  panna_cotta:         'milk_whole',
  risotto:             'rice_white',
  bibimbap:            'rice_white',
  paella:              'rice_white',
  peking_duck:         'chicken_thigh',
  gyoza:               'pork_tenderloin',
  dumplings:           'pork_tenderloin',
  spring_rolls:        'pork_tenderloin',
  samosa:              'potato_baked',
  takoyaki:            'shrimp',
  crab_cakes:          'shrimp',
  scallops:            'shrimp',
  lobster_bisque:      'shrimp',
  shrimp_and_grits:    'shrimp',
  mussels:             'shrimp',
  oysters:             'shrimp',
  tuna_tartare:        'tuna_canned',
  beef_carpaccio:      'beef_steak',
  beef_tartare:        'beef_steak',
  filet_mignon:        'beef_steak',
  prime_rib:           'beef_steak',
  pork_chop:           'pork_tenderloin',
  pulled_pork_sandwich:'pork_tenderloin',
  baby_back_ribs:      'pork_tenderloin',
}

/** Map a Food101 label string to a FoodItem from the bundled database. Returns null if no match. */
export function labelToFoodItem(label: string): FoodItem | null {
  const foodId = LABEL_TO_FOOD_ID[label]
  if (foodId) {
    return COMMON_FOODS.find(f => f.id === foodId) ?? null
  }
  // Fallback: try partial name match
  const keyword = label.replace(/_/g, ' ').toLowerCase()
  return COMMON_FOODS.find(f => f.name.toLowerCase().includes(keyword)) ?? null
}
