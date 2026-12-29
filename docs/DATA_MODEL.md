# Initial Data Model

Conceptual schema only. Confirm product decisions before generating Prisma migrations.

## Core entities
| Entity | Essential fields | Relationships / rules |
|---|---|---|
| UserProfile | id, auth_subject, time_zone, unit_preferences, theme | One profile per authenticated identity |
| NutritionGoal | id, user_id, effective_date, calories, protein_g, carbs_g, fat_g, optional targets | User owns goals; historical effective dates |
| Food | id, owner_id nullable, provider, external_id, name, barcode nullable, nutrients, basis_type, basis_quantity, serving_mass_g nullable | Global/provider or user-created; preserve provenance |
| DiaryEntry | id, user_id, local_date, meal_type, food_snapshot, quantity, selected_unit, computed_nutrients, created_at | Immutable source snapshot; editable log record |
| FavoriteFood | user_id, food_id | Unique per user and food |
| MealPreset | id, user_id, name | Contains MealPresetItem rows |
| MealPresetItem | id, preset_id, food_reference, quantity, unit, nutrient_snapshot | Fixed portions; preserve provenance |
| Exercise | id, owner_id nullable, name, muscles, instructions, media_reference | Shared or custom; licensed assets only |
| Routine | id, user_id, name | Contains ordered RoutineExercise rows |
| RoutineExercise | id, routine_id, exercise_id, sort_order | Contains planned RoutineSet rows |
| RoutineSet | id, routine_exercise_id, set_order, target_reps, target_weight_kg | Template only |
| WorkoutSession | id, user_id, started_at, ended_at, name, routine_id nullable | Historical event |
| SessionExercise | id, session_id, exercise_snapshot, sort_order | Contains performed SessionSet rows |
| SessionSet | id, session_exercise_id, set_order, reps, weight_kg, completed_at | Actual performance |

## Integrity rules
- All personal records have owner-scoped queries and server-side authorization.
- Deleting templates must not delete historical sessions.
- Snapshot source names, quantities, and nutrition at log time.
- Enforce nonnegative quantities and valid units; distinguish missing values from zero.
- Barcode is not globally unique to a user's custom record; provider matches may conflict.
- Use migrations, foreign keys, indexes on owner/date, and defined cascade/retention behavior.

## Still to specify
Exact numeric precision, meal categories, time-zone changes, soft vs hard deletion, media storage, food provider mapping, and audit/backup requirements.
