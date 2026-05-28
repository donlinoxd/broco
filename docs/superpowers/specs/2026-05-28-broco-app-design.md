# Broco — App Design Spec

**Date:** 2026-05-28  
**Status:** Approved  
**Platform:** Android-first (Expo 56, React Native, NativeWind)

---

## 1. Product Overview

Broco is an offline-first calorie and macro nutrition tracker. Its core differentiator is that every AI feature — food photo recognition and behavioral coaching — runs entirely on-device with no internet required after the initial model download. No account, no cloud, no data sold.

**Target users:**
- Primary: casual health-conscious users who want to eat better and build sustainable habits
- Secondary: fitness-focused users (gym-goers, athletes) who want precise macro tracking

**Monetization:** Free at launch. Ads or one-time "remove ads" IAP added later.

---

## 2. What Makes Broco Unique

Every competitor (MyFitnessPal, MacroFactor, Cronometer, Lifesum, Noom) requires internet for AI features and charges a premium subscription. Broco owns three gaps none of them fill:

| Differentiator | Details |
|---|---|
| 100% offline AI food recognition | Food101 TFLite model bundled in APK — works with zero internet |
| Free local LLM behavioral coach | Gemma 2B runs on-device via llama.rn — no subscription, fully private |
| No account required | All data stays on-device, never leaves the phone |

---

## 3. Visual Design

**Style:** Bold & Modern  
**Theme:** Deep green gradient header zone, white floating cards below, light grey page background (`#f4f4f4`)  
**Primary color:** `#2e7d32` / `#1b5e20` (dark green gradient)  
**Accent colors:** `#4caf50` (progress), `#ff7043` (protein), `#f9a825` (carbs), `#00acc1` (fat/water)  
**Typography:** Roboto (already installed)  
**Mascot:** Broco — a kawaii broccoli character with a blue sports headband. Used as the AI coach avatar throughout the app.  
**Cards:** White, `border-radius: 16px`, `box-shadow: 0 2px 12px rgba(0,0,0,0.08)`  
**Inspiration:** Clean card-based layout similar to modern fintech apps — minimal clutter, strong visual hierarchy, mascot-driven personality.

---

## 4. Navigation

5-tab bottom navigation. A floating `+` FAB overlays the center of the tab bar as a quick-log shortcut — it is not a tab, it opens the Log Food screen directly.

Tab order (left → right):

| Position | Tab | Icon | Purpose |
|---|---|---|---|
| 1 | Home | 🏠 | Daily smart dashboard |
| 2 | Log | 📷 | Add food (camera / search / barcode) |
| — | *(FAB)* | + | Quick-log shortcut — overlays center, opens Log screen |
| 3 | Insights | 📈 | Trends, charts, streaks |
| 4 | Coach | 💬 | Broco chat |
| 5 | Profile | 👤 | Goals, lifestyle, model downloads |

---

## 5. Screens

### 5.1 Home Screen

Scrollable. Deep green gradient header fades into white card zone.

**Header zone:**
- Greeting with day/date ("Good morning, Lino!")
- Broco mascot coach insight card — one contextual tip pulled from today's log (e.g. "You're 33g short on protein")
- Taps through to full Coach screen

**White card zone (scrollable):**
- Calorie progress card: large number, progress bar, eaten / goal / burned
- Macro row: Protein, Carbs, Fat — each as a small card with colored progress bar, grams logged vs. target
- Water tracker card: glass count with progress bar
- Fasting window card: active window timer or completion status
- Today's meals list: grouped by Breakfast / Lunch / Dinner / Snacks, each showing items and total kcal. "Not logged yet" rows with `+ Add` CTA.

### 5.2 Log Food Screen

Three tabs in the header: **Camera** (default) | **Search** | **Barcode**

**Camera tab:**
- Full-width viewfinder with green corner-bracket overlay
- On snap: AI result card slides up showing:
  - Food name + confidence % (e.g. "Grilled Chicken Rice — 94%")
  - Nutrition breakdown: kcal, protein, carbs, fat
  - Portion size selector (serving size with gram equivalent)
  - Meal tag selector: Breakfast / Lunch / Dinner / Snack
  - "Add to Log" primary button
  - Top-3 alternative matches below in case AI was wrong
- Fallback: if confidence < 50%, show search with pre-filled query

**Search tab:**
- Text search against bundled USDA FoodData SQLite
- Results show food name + kcal per 100g
- Tap → same confirm card as Camera result

**Barcode tab:**
- Camera scanner for barcodes
- First scan of an unknown barcode: fetches from Open Food Facts API (requires internet for this one request), then caches result locally
- All subsequent scans of cached barcodes: fully offline
- Same confirm card pattern

### 5.3 Coach Screen (Broco)

**Header:** Full-width deep green gradient with Broco mascot centered, name "Broco", tagline "Your offline nutrition coach · Always private"

**Chat interface:**
- Broco messages: white bubble, left-aligned, mascot avatar
- User messages: green gradient bubble, right-aligned
- Weekly check-in cards: green-tinted with "WEEKLY CHECK-IN" label — distinct from normal chat
- Input bar: rounded white pill at bottom with send button

**Context injected into Gemma system prompt:**
- Today's food log (meals, kcal, macros)
- Macro targets and remaining amounts
- Current weight + goal weight
- Active IF window and status
- Streak count and recent trend (e.g. "5/7 days hit goal this week")
- Weekly summary (avg calories, macro distribution)

**Behavioral features:**
- Proactive nudges when macro gaps are large (e.g. if protein < 50% of target by 6pm)
- Weekly check-in message every Monday morning
- Streak milestone celebrations (7 days, 30 days, etc.)
- Meal suggestions that fit remaining kcal + macros
- Motivational messages on streak breaks ("One miss doesn't break a streak — get back on it!")

### 5.4 Insights Screen

**Header:** Deep green gradient with 7 / 30 / 90 day toggle

**Cards (scrollable):**
- Logging streak: week-view grid (green = logged, grey = missed), streak count
- Calorie bar chart: daily bars for selected period, avg line, goal line
- Macro distribution donut chart: protein / carbs / fat % breakdown
- Weight trend: current weight, goal, delta for period, progress to goal
- Most-logged foods: top 5 by frequency (coming in v2)
- Meal timing heatmap: when during the day user eats (coming in v2)

### 5.5 Profile Screen

- Goals section: weight goal, daily calorie target, macro targets (editable)
- Lifestyle section: activity level, sleep hours, IF window (toggle + time picker)
- Water target (glasses per day)
- AI Model Manager: Food101 status (bundled, always ready), Gemma download status with progress bar and storage size
- Data export: export log as CSV
- App preferences: theme (light/dark coming v2), units (kg/lbs, metric/imperial)

---

## 6. AI Stack

### 6.1 Food Recognition — Food101

| Item | Detail |
|---|---|
| Model | MobileNetV2 fine-tuned on Food101 dataset |
| Format | TFLite (quantized, ~10MB) |
| Runtime | `react-native-fast-tflite` |
| Categories | 101 food categories |
| Output | Top-3 predictions with confidence scores |
| Nutrition mapping | Prediction label → USDA FoodData lookup |
| Delivery | Bundled in APK — zero download required |
| Fallback | If top confidence < 50% → open Search with pre-filled query |

### 6.2 AI Coach — Qwen2.5-3B-Instruct

No fitness-specific fine-tuned GGUF model of sufficient quality exists (as of May 2026). The correct approach is a strong general instruction model with a detailed system prompt that injects the user's full nutrition context. This is more reliable than poor-quality domain fine-tunes.

| Item | Detail |
|---|---|
| Model | Qwen2.5-3B-Instruct Q4_K_M — official GGUF from Qwen team |
| Size | ~2.0 GB (Q4_K_M quantized from ~6 GB float16 original) |
| Runtime | `llama.rn` (llama.cpp React Native bindings) |
| Download | On-demand — prompted on first Coach tab visit. One model, no choice presented to user. |
| Download UX | Background download, resumable, progress shown in Profile |
| Privacy | Inference fully on-device, tokens never leave the phone |
| Context window | 128K tokens (Qwen2.5) — ample for full conversation + user log history |
| System prompt | Injected with user context on every conversation turn (see §5.3) |

### 6.3 Data Layer

| Store | Library | Contents |
|---|---|---|
| Primary DB | expo-sqlite + Drizzle ORM | Meals, food log entries, weight entries |
| Settings | MMKV | User preferences, streak data, IF window, targets |
| Food search | SQLite (bundled) | USDA FoodData Central subset (~5MB) |
| Barcode cache | MMKV / SQLite | Open Food Facts results cached per barcode |

**Why expo-sqlite + Drizzle over WatermelonDB:** Drizzle uses a plain TypeScript schema (no class decorators, no Babel plugins), has first-class Expo support, type-safe query builder, and Drizzle Kit handles migrations automatically. WatermelonDB's decorator-based approach caused Babel compilation failures with Expo 56's ESNext target.

Migrations are generated by `drizzle-kit generate` and run automatically on app start via `useMigrations` from `drizzle-orm/expo-sqlite/migrator`.

No user account. No remote sync. No analytics SDK. All data on-device.

---

## 7. Onboarding Flow

5 steps, target < 2 minutes to complete. Broco mascot guides every step.

1. **Welcome** — Mascot greeting, one-line value prop, "no account ever" promise
2. **Your Goal** — Choose: Lose weight / Maintain / Gain muscle. Enter current weight + target weight.
3. **Lifestyle** — Activity level (sedentary / light / moderate / very active), sleep hours, optional IF window
4. **Your Targets** — TDEE + macro targets auto-calculated from inputs. Broco explains each number. User can adjust. Displayed as the calorie goal and macro split they'll see daily.
5. **AI Coach Download** *(optional)* — Explains what Broco Coach is (Qwen2.5-3B, ~2.0 GB, fully offline). Single download button or skip. Skipping goes straight to the home screen. Download available anytime from Profile.

**Principles:**
- No account creation at any point
- Every step is skippable (revisit in Profile)
- AI download never gates core functionality

---

## 8. MVP Scope

### In scope
- Full onboarding flow
- Home dashboard (macros, meals, water, fasting)
- Food logging: camera (Food101) + manual search (USDA) + barcode (Open Food Facts cached)
- Coach screen with Gemma (context-aware chat, meal suggestions, weekly check-ins)
- Insights: streak, calorie chart, macro donut, weight trend
- Profile: goals, lifestyle settings, model manager

### Out of scope (v2+)
- Light/dark theme toggle
- Most-logged foods and meal timing heatmap
- Social features
- Apple Watch / wearable sync
- iCloud / Google Drive backup
- iOS build

---

## 9. Tech Stack Summary

| Layer | Choice |
|---|---|
| Framework | Expo 56, React Native 0.85 |
| Navigation | Expo Router (file-based) |
| Styling | NativeWind v4 (Tailwind for RN) |
| State | Zustand (global), React Query (async data) |
| DB | expo-sqlite + Drizzle ORM + MMKV |
| Food AI | react-native-fast-tflite (Food101 TFLite) |
| LLM | llama.rn (Qwen2.5-3B-Instruct GGUF, default) |
| Camera | expo-camera (photo + barcode scanning) |
| Charts | react-native-gifted-charts or Victory Native |
| Fonts | Roboto (already installed via @expo-google-fonts/roboto) |
