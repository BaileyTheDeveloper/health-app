# Functional and Nonfunctional Requirements

Priority: **P0** = first usable release; **P1** = follow-up; **P2** = later proposal. Changes to priority require approval.

## Accounts and settings
- **P0** Sign up, sign in/out, password recovery, secure session handling, and account deletion.
- **P0** Set preferred mass units (kg/lb), food units where applicable (g/oz/servings), theme (light/dark/system), and daily calorie/protein/carbohydrate/fat goals.
- **P1** Optional additional targets such as sugar, fiber, sodium, and water.

## Nutrition
- **P0** Food diary by date and meal category; add, edit, delete entries; daily totals and goal progress.
- **P0** Manual foods with calories, protein, carbs, and fat per specified serving; retain data source and user ownership.
- **P0** Search foods by text, select a serving and quantity, and log the calculated nutrient totals.
- **P0** Support serving-based and mass-based entries where source data permits conversion; never infer serving weight if unknown.
- **P1** Scan barcode with camera permission, retrieve food matches from a selected licensed/provider dataset, and fall back to manual entry if unavailable.
- **P1** Favorite foods and create reusable meal presets containing foods and fixed portions; log a preset as independent diary entries.
- **P1** Historical charts, recipes, body-weight and water tracking.

### Nutrition acceptance criteria
1. Given a food with 200 kcal and 10 g protein per 100 g, logging 150 g produces 300 kcal and 15 g protein before display rounding.
2. Editing or deleting a diary entry recalculates the corresponding day's totals and persists after restart.
3. Search, barcode, and manual-entry flows handle no results, missing nutrients, permission denial, and network failure without fabricating values.
4. A favorite or meal preset can be reused without retroactively altering earlier diary records.

## Workouts
- **P0** Search and browse an exercise library; show exercise name, targeted muscles, technique instructions, and licensed visual media when available.
- **P0** Add custom exercises with name, target muscles, instructions, and optional user-provided image.
- **P0** Create, rename, edit, reorder, and delete reusable routines containing exercises and planned sets/reps/weight.
- **P0** Start a workout from a routine or blank session; record performed sets with reps and weight, edit entries, and complete a session.
- **P0** View workout history; preserve completed session data when templates change.
- **P1** Rest timers, personal records, exercise substitutions, notes, and progress charts.

### Workout acceptance criteria
1. Changing a routine after a session is completed does not modify that historical session.
2. A user can record multiple sets with different weights and reps for one exercise.
3. Unit changes display equivalent weights without changing the underlying stored value.
4. A user cannot read or modify another user's workouts or custom exercises.

## Cross-cutting quality
- **P0** Responsive iOS/Android layout including small screens, safe areas, font scaling, and no clipped interactive controls.
- **P0** Light, dark, and system theme support; accessible labels, touch targets, focus order, and contrast.
- **P0** Loading, empty, validation, network-error, and retry states.
- **P0** Server-side ownership checks, input validation, secure transport, secrets management, and data deletion handling.
- **P0** Document the expected behavior when offline; at minimum, never silently discard unsaved changes.
- **P1** Export user data in a documented machine-readable format.

## Clarifications before coding
Select nutrition data source and terms; define serving/quantity semantics; choose offline sync policy; determine exercise-media licensing; decide whether custom backend and app-store publishing are required. Do not treat these as settled.
