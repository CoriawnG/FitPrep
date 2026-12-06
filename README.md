# FitPrep – Workout Scheduler, Coach & Meal-Prep PWA

FitPrep is a free, installable Progressive Web App that helps you plan workouts, batch-cook meals, and track progress — **entirely offline, with no accounts and no server**. All your data lives on your own device (IndexedDB).

This is a personal/small-group tool (you plus a few friends). It is **not** a medical product.

---

## Stack (chosen for offline use + easy GitHub Pages)

**Vanilla JavaScript (ES modules), no build step, no framework.**

- **Why:** Zero npm dependencies at runtime means nothing can break offline, no bundle step is required, and deployment is just copying static files to GitHub Pages. It works in any modern browser, including Safari on iPhone.
- **Storage:** Native IndexedDB (versioned schema with migrations) via a tiny wrapper in `js/db.js`.
- **Offline:** A hand-written service worker (`sw.js`) caches the app shell, the bundled exercise library, and the bundled recipe library so the app works fully without internet.
- **Installability:** Web App Manifest (`manifest.json`) + SVG icons for "Add to Home Screen" on Android and iPhone.
- **Charts:** Hand-rolled SVG sparklines (no charting library to bundle).
- **Tests:** Plain Node scripts in `tests/` (no test runner to install).
## What's built (Phases 1 + core Phase 2; Phase 3 scaffolding prepared)

### Phase 1 – Core
- **Onboarding questionnaire** (9 steps): goals (multi-select + primary), experience, schedule, equipment (location + checklist + optional photos), body stats, injuries/limitations, dietary filters + allergies + disliked foods, budget toggle, cooking preferences. All editable later in Settings.
- **Workout plan generator:** builds a weekly plan from goals, experience, schedule, equipment and injuries, using a bundled library of **81 exercises** tagged by muscle group, equipment, difficulty and contraindications.
- **Missed-workout handling:** reshuffles the week instead of marking failure.
- **Guided workout mode:** exercise list, sets/reps/weight logging, rest timer with vibration cue, form tips, demo links, "swap exercise" and "equipment busy" buttons.
- **Progressive overload:** suggests weight/rep increases from logged history.
- **Meal-prep planner:** weekly batch-cooking plan from a bundled library of **38 recipes** with detailed step-by-step cooking directions, heat levels, cooking times, oven temperatures, macros, cost tiers, diet tags and allergens. Respects dietary filters, allergies, dislikes, available kitchen appliances and the budget toggle.
- **Nutrition targets:** calories/protein/carbs/fat from goal and stats, adjusted for training vs rest days. Enforces sensible minimums (never below 1,200 kcal/day).
- **Shopping list:** auto-generated from the meal plan, scaled to servings, grouped by store aisle, with check-off. Works offline.
- **Prep-day mode:** step-by-step cooking timeline with timers.
- **"Plan My Week":** generates workouts + meals + shopping list together.

### Phase 2 – Rules-based coach & progress (core built)
- **Daily check-in** (sleep, soreness, energy, mood). The coach swaps in lighter/recovery sessions when scores are low.
- **Coach tips screen:** context-aware tips, exercise-swap suggestions, and a searchable FAQ powered by rules + the exercise library.
- **Progress dashboard:** weight trend, strength per lift, consistency streak, and weekly recap.
- **Calendar export (.ics)** of the workout schedule.

### Phase 3 – scaffolding / hooks prepared (not fully built)
- Open Food Facts lookup structure for custom foods/recipes (no API key).
- Custom exercise & recipe creation stubs.
- Health/wearable CSV import stub.
## Folder structure

```
fitprep/
├── index.html              # App shell (SPA, hash-routed)
├── manifest.json           # PWA install manifest
├── sw.js                   # Service worker (offline cache)
├── 404.html                # GitHub Pages SPA fallback
├── favicon.svg / icons/icon.svg
├── css/style.css           # Dark-mode, thumb-friendly CSS
├── data/                   # Bundled libraries (cached offline)
│   ├── exercises.json      # 81 exercises
│   └── recipes.json        # 31 recipes
├── js/                     # App modules (ES modules)
│   ├── db.js               # Native IndexedDB wrapper
│   ├── schema.js           # Versioned schema + migrations + settings KV
│   ├── config.js           # Defaults, health minimums, option lists
│   ├── planner.js          # Workout + meal + nutrition generation
│   ├── shopping.js         # Shopping-list builder
│   ├── coach.js            # Rules-based CoachService (AI-pluggable interface)
│   ├── checkins.js         # Daily check-in + scoring
│   ├── progress.js         # SVG charts + streak
│   ├── ics.js              # .ics calendar export
│   ├── backup.js           # JSON export / import
│   ├── ui.js               # Shared DOM helpers
│   └── pages/              # dashboard, onboarding, settings, workout, meals,
│                           # shopping, prepday, coach, progress
├── tests/                  # Plain-Node test suites
│   ├── nutrition.test.js
│   ├── planner.test.js
│   ├── coach.test.js
│   └── shopping.test.js
├── .github/workflows/deploy.yml
├── .gitignore
├── package.json
└── README.md
```

## Data models (all local, versioned)

- **Profile** — onboarding answers, goals, equipment, injuries, diet/allergy filters, budget, cooking prefs, equipment photos (data URLs stored locally).
- **Exercises / Recipes** — bundled read-only libraries (custom versions can be added by the user).
## Local development

No install, no build step:

```bash
# Option A: open directly
open index.html   # or double-click index.html

# Option B: serve with any static server (recommended for service worker)
npx serve .       # if you have npx; or python -m http.server, etc.
```

The service worker only registers on `http://localhost` or `https://` (not `file://`), so use a local server to test offline/PWA behavior.

Run the test suites:

```bash
npm test
```

Expected: all 4 suites pass (nutrition, coach, shopping, planner).

## Deploy to GitHub Pages

FitPrep is a static site. The repo includes a GitHub Actions workflow that deploys to GitHub Pages on every push to `main`.

1. Create a public GitHub repo and push this code to the `main` branch.
2. In the repo, go to **Settings → Pages**:
   - Build and deployment source: **GitHub Actions**.
3. The workflow (`.github/workflows/deploy.yml`) builds nothing and deploys the folder directly.
4. Your site will be live at `https://<user>.github.io/<repo>/`.

**Sub-path base URL:** GitHub Pages project sites are served from `/<repo>/`. All internal references in FitPrep use relative paths (CSS, JS, data, manifest, service worker), so the app works correctly under the repo sub-path without any build-time rewriting.

## How friends install the PWA

No app store. Friends open the site in a mobile browser and "install" it:

### Android (Chrome)
1. Open the GitHub Pages URL in Chrome on Android.
2. Tap the menu (⋮) → **Add to Home screen**.
3. Confirm. FitPrep appears on the home screen and launches standalone, offline-capable.

### iPhone (Safari)
1. Open the GitHub Pages URL in Safari.
2. Tap the **Share** button (square with arrow).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**. FitPrep appears on the home screen.

> **iOS note:** Safari on iOS does not support push notifications or background sync, and service workers have some limitations. Reminders are shown in-app; critical alerts are not available on iOS. The app still works fully offline once installed.

## Data backup (so you don't lose data)

All data is stored only on your device. There is no cloud account, so **export a backup before clearing data or switching phones.**

1. Open **Settings → Data & privacy**.
2. Tap **Export backup** — this downloads a `.json` file with everything (profile, workouts, logs, check-ins, meals, photos).
3. Keep that file safe (copy it to your computer/cloud).
4. To restore on another device: open FitPrep there, go to Settings, tap **Import backup**, and choose the `.json` file. (You may need to run through onboarding once on a fresh device.)

## Health disclaimer

FitPrep provides **general fitness and nutrition guidance only**. It is **not** a substitute for professional medical advice, diagnosis, or treatment.

- Always consult a doctor before starting a new exercise or diet program, especially if you have injuries, medical conditions, or take medication.
- Calorie targets never drop below sensible minimums (1,200 kcal/day for most adults, higher if you train).
- Flag injuries/conditions in Settings so the coach chooses conservative options.
- Stop and seek medical care if you feel pain, dizziness, or become unwell during a workout.

No extreme diets or very low calorie targets are ever suggested.

## Future: AI Coach

The on-device coach is **rules-based today (no AI, no API key)**. The code is designed so AI can be added later without secrets in this repo:

- A single **`CoachService` interface** (`js/coach.js`) backs the tips/swap/faq logic. A future AI provider can implement the same interface and run alongside the rules-based coach.
- A **disabled "AI Coach (coming soon)"** section in Settings holds fields for a proxy URL and optional shared passcode — not used yet.
- Equipment photos are stored locally as data URLs so a future AI recognition feature can read them.

**Planned proxy (Cloudflare Worker):** holds the AI API key as a secret (never in this repo), restricts requests to this app's GitHub Pages origin, applies rate limiting, and optionally requires the shared passcode.

**Planned features:** AI coach chat and equipment recognition from your locally-stored photos.

No AI features are built in this release.

## License

ISC. Built for personal use by the owner and a small group of friends.
- **Workouts** — the generated weekly plan (7 days, rest or workout with exercises).
- **Logs** — per-exercise set logs (reps, weight) used for progressive overload.
- **Check-ins** — daily sleep/soreness/energy/mood (1–5).
- **Meal plans** — weekly assigned recipes.
- **Settings** — key/value store (profile snapshot, disclaimer flag, future AI proxy settings).
- **EquipmentPhotos** — base64 photos stored locally for future AI recognition.