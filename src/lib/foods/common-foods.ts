export type FoodItem = {
  id: string
  name: string
  caloriesPer100g: number
  proteinPer100g: number
  carbsPer100g: number
  fatPer100g: number
  defaultPortionGrams: number
}

export const COMMON_FOODS: FoodItem[] = [
  // Grains
  { id: 'rice_white',       name: 'White Rice (cooked)',       caloriesPer100g: 130, proteinPer100g: 2.7,  carbsPer100g: 28.2, fatPer100g: 0.3,  defaultPortionGrams: 150 },
  { id: 'rice_brown',       name: 'Brown Rice (cooked)',       caloriesPer100g: 112, proteinPer100g: 2.6,  carbsPer100g: 23.5, fatPer100g: 0.9,  defaultPortionGrams: 150 },
  { id: 'oats',             name: 'Oats (dry)',                caloriesPer100g: 389, proteinPer100g: 17.0, carbsPer100g: 66.0, fatPer100g: 7.0,  defaultPortionGrams: 80  },
  { id: 'pasta_cooked',     name: 'Pasta (cooked)',            caloriesPer100g: 131, proteinPer100g: 5.0,  carbsPer100g: 25.0, fatPer100g: 1.1,  defaultPortionGrams: 200 },
  { id: 'bread_white',      name: 'White Bread',               caloriesPer100g: 265, proteinPer100g: 9.0,  carbsPer100g: 49.0, fatPer100g: 3.2,  defaultPortionGrams: 60  },
  { id: 'bread_whole',      name: 'Whole Wheat Bread',         caloriesPer100g: 247, proteinPer100g: 13.0, carbsPer100g: 41.0, fatPer100g: 3.4,  defaultPortionGrams: 60  },
  { id: 'quinoa',           name: 'Quinoa (cooked)',           caloriesPer100g: 120, proteinPer100g: 4.4,  carbsPer100g: 21.0, fatPer100g: 1.9,  defaultPortionGrams: 180 },
  { id: 'potato_baked',     name: 'Potato (baked)',            caloriesPer100g: 93,  proteinPer100g: 2.5,  carbsPer100g: 21.0, fatPer100g: 0.1,  defaultPortionGrams: 200 },
  { id: 'sweet_potato',     name: 'Sweet Potato (cooked)',     caloriesPer100g: 86,  proteinPer100g: 1.6,  carbsPer100g: 20.0, fatPer100g: 0.1,  defaultPortionGrams: 150 },
  { id: 'corn',             name: 'Corn (cooked)',             caloriesPer100g: 96,  proteinPer100g: 3.4,  carbsPer100g: 21.0, fatPer100g: 1.5,  defaultPortionGrams: 100 },
  // Proteins
  { id: 'chicken_breast',   name: 'Chicken Breast (cooked)',   caloriesPer100g: 165, proteinPer100g: 31.0, carbsPer100g: 0.0,  fatPer100g: 3.6,  defaultPortionGrams: 150 },
  { id: 'chicken_thigh',    name: 'Chicken Thigh (cooked)',    caloriesPer100g: 209, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 11.0, defaultPortionGrams: 150 },
  { id: 'beef_ground',      name: 'Ground Beef 80% (cooked)',  caloriesPer100g: 215, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 13.0, defaultPortionGrams: 150 },
  { id: 'beef_steak',       name: 'Beef Steak (cooked)',       caloriesPer100g: 271, proteinPer100g: 26.0, carbsPer100g: 0.0,  fatPer100g: 18.0, defaultPortionGrams: 200 },
  { id: 'pork_tenderloin',  name: 'Pork Tenderloin (cooked)',  caloriesPer100g: 143, proteinPer100g: 24.0, carbsPer100g: 0.0,  fatPer100g: 4.5,  defaultPortionGrams: 150 },
  { id: 'salmon',           name: 'Salmon (cooked)',           caloriesPer100g: 208, proteinPer100g: 20.0, carbsPer100g: 0.0,  fatPer100g: 13.0, defaultPortionGrams: 150 },
  { id: 'tuna_canned',      name: 'Tuna (canned in water)',    caloriesPer100g: 109, proteinPer100g: 24.0, carbsPer100g: 0.0,  fatPer100g: 1.0,  defaultPortionGrams: 100 },
  { id: 'shrimp',           name: 'Shrimp (cooked)',           caloriesPer100g: 99,  proteinPer100g: 24.0, carbsPer100g: 0.2,  fatPer100g: 0.3,  defaultPortionGrams: 100 },
  { id: 'egg_whole',        name: 'Egg (whole)',               caloriesPer100g: 155, proteinPer100g: 13.0, carbsPer100g: 1.1,  fatPer100g: 11.0, defaultPortionGrams: 60  },
  { id: 'egg_white',        name: 'Egg White',                 caloriesPer100g: 52,  proteinPer100g: 11.0, carbsPer100g: 0.7,  fatPer100g: 0.2,  defaultPortionGrams: 100 },
  { id: 'tofu',             name: 'Tofu (firm)',               caloriesPer100g: 76,  proteinPer100g: 8.0,  carbsPer100g: 1.9,  fatPer100g: 4.8,  defaultPortionGrams: 150 },
  { id: 'whey_protein',     name: 'Whey Protein Powder',       caloriesPer100g: 352, proteinPer100g: 75.0, carbsPer100g: 5.0,  fatPer100g: 3.0,  defaultPortionGrams: 30  },
  // Legumes
  { id: 'lentils',          name: 'Lentils (cooked)',          caloriesPer100g: 116, proteinPer100g: 9.0,  carbsPer100g: 20.0, fatPer100g: 0.4,  defaultPortionGrams: 200 },
  { id: 'black_beans',      name: 'Black Beans (cooked)',      caloriesPer100g: 132, proteinPer100g: 9.0,  carbsPer100g: 24.0, fatPer100g: 0.5,  defaultPortionGrams: 200 },
  { id: 'chickpeas',        name: 'Chickpeas (cooked)',        caloriesPer100g: 164, proteinPer100g: 8.9,  carbsPer100g: 27.0, fatPer100g: 2.6,  defaultPortionGrams: 200 },
  // Dairy
  { id: 'milk_whole',       name: 'Whole Milk',                caloriesPer100g: 61,  proteinPer100g: 3.2,  carbsPer100g: 4.8,  fatPer100g: 3.3,  defaultPortionGrams: 250 },
  { id: 'milk_2pct',        name: 'Milk (2%)',                 caloriesPer100g: 50,  proteinPer100g: 3.3,  carbsPer100g: 4.8,  fatPer100g: 2.0,  defaultPortionGrams: 250 },
  { id: 'greek_yogurt',     name: 'Greek Yogurt (plain)',      caloriesPer100g: 59,  proteinPer100g: 10.0, carbsPer100g: 3.6,  fatPer100g: 0.4,  defaultPortionGrams: 200 },
  { id: 'cottage_cheese',   name: 'Cottage Cheese',            caloriesPer100g: 98,  proteinPer100g: 11.0, carbsPer100g: 3.4,  fatPer100g: 4.3,  defaultPortionGrams: 200 },
  { id: 'cheddar',          name: 'Cheddar Cheese',            caloriesPer100g: 403, proteinPer100g: 25.0, carbsPer100g: 1.3,  fatPer100g: 33.0, defaultPortionGrams: 30  },
  { id: 'mozzarella',       name: 'Mozzarella',                caloriesPer100g: 280, proteinPer100g: 28.0, carbsPer100g: 2.2,  fatPer100g: 17.0, defaultPortionGrams: 50  },
  // Fats & Nuts
  { id: 'avocado',          name: 'Avocado',                   caloriesPer100g: 160, proteinPer100g: 2.0,  carbsPer100g: 9.0,  fatPer100g: 15.0, defaultPortionGrams: 80  },
  { id: 'olive_oil',        name: 'Olive Oil',                 caloriesPer100g: 884, proteinPer100g: 0.0,  carbsPer100g: 0.0,  fatPer100g: 100.0,defaultPortionGrams: 15  },
  { id: 'butter',           name: 'Butter',                    caloriesPer100g: 717, proteinPer100g: 0.9,  carbsPer100g: 0.1,  fatPer100g: 81.0, defaultPortionGrams: 15  },
  { id: 'almonds',          name: 'Almonds',                   caloriesPer100g: 579, proteinPer100g: 21.0, carbsPer100g: 22.0, fatPer100g: 50.0, defaultPortionGrams: 30  },
  { id: 'walnuts',          name: 'Walnuts',                   caloriesPer100g: 654, proteinPer100g: 15.0, carbsPer100g: 14.0, fatPer100g: 65.0, defaultPortionGrams: 30  },
  { id: 'cashews',          name: 'Cashews',                   caloriesPer100g: 553, proteinPer100g: 18.0, carbsPer100g: 30.0, fatPer100g: 44.0, defaultPortionGrams: 30  },
  { id: 'peanut_butter',    name: 'Peanut Butter',             caloriesPer100g: 588, proteinPer100g: 25.0, carbsPer100g: 20.0, fatPer100g: 50.0, defaultPortionGrams: 32  },
  // Fruits
  { id: 'banana',           name: 'Banana',                    caloriesPer100g: 89,  proteinPer100g: 1.1,  carbsPer100g: 23.0, fatPer100g: 0.3,  defaultPortionGrams: 120 },
  { id: 'apple',            name: 'Apple',                     caloriesPer100g: 52,  proteinPer100g: 0.3,  carbsPer100g: 14.0, fatPer100g: 0.2,  defaultPortionGrams: 182 },
  { id: 'orange',           name: 'Orange',                    caloriesPer100g: 47,  proteinPer100g: 0.9,  carbsPer100g: 12.0, fatPer100g: 0.1,  defaultPortionGrams: 131 },
  { id: 'strawberries',     name: 'Strawberries',              caloriesPer100g: 32,  proteinPer100g: 0.7,  carbsPer100g: 7.7,  fatPer100g: 0.3,  defaultPortionGrams: 100 },
  { id: 'blueberries',      name: 'Blueberries',               caloriesPer100g: 57,  proteinPer100g: 0.7,  carbsPer100g: 14.0, fatPer100g: 0.3,  defaultPortionGrams: 100 },
  // Vegetables
  { id: 'broccoli',         name: 'Broccoli (cooked)',         caloriesPer100g: 34,  proteinPer100g: 2.8,  carbsPer100g: 7.0,  fatPer100g: 0.4,  defaultPortionGrams: 150 },
  { id: 'spinach',          name: 'Spinach (raw)',             caloriesPer100g: 23,  proteinPer100g: 2.9,  carbsPer100g: 3.6,  fatPer100g: 0.4,  defaultPortionGrams: 100 },
  { id: 'carrot',           name: 'Carrot (raw)',              caloriesPer100g: 41,  proteinPer100g: 0.9,  carbsPer100g: 10.0, fatPer100g: 0.2,  defaultPortionGrams: 100 },
  { id: 'tomato',           name: 'Tomato (raw)',              caloriesPer100g: 18,  proteinPer100g: 0.9,  carbsPer100g: 3.9,  fatPer100g: 0.2,  defaultPortionGrams: 150 },
  { id: 'cucumber',         name: 'Cucumber (raw)',            caloriesPer100g: 15,  proteinPer100g: 0.6,  carbsPer100g: 3.6,  fatPer100g: 0.1,  defaultPortionGrams: 150 },
  { id: 'bell_pepper',      name: 'Bell Pepper (raw)',         caloriesPer100g: 31,  proteinPer100g: 1.0,  carbsPer100g: 7.0,  fatPer100g: 0.3,  defaultPortionGrams: 150 },
]
