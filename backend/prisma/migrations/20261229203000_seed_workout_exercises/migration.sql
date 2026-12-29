-- Seed text-only built-in exercises.
INSERT INTO "Exercise" ("id", "name", "muscles", "instructions", "source", "updatedAt") VALUES
  ('exercise-bench-press', 'Barbell Bench Press', '["chest","triceps","shoulders"]', 'Lie on a bench, lower the bar with control, and press upward.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-squat', 'Barbell Back Squat', '["quadriceps","glutes","hamstrings"]', 'Set the bar on your upper back, squat to a controlled depth, and stand.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-deadlift', 'Barbell Deadlift', '["hamstrings","glutes","back"]', 'Hinge and pull the bar close while keeping a neutral spine.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-row', 'Seated Cable Row', '["back","biceps"]', 'Pull the handle toward your torso while keeping your spine neutral.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-overhead-press', 'Overhead Press', '["shoulders","triceps"]', 'Press the bar overhead without leaning the torso backward.', 'BUILT_IN', CURRENT_TIMESTAMP),
  ('exercise-lunge', 'Walking Lunge', '["quadriceps","glutes","hamstrings"]', 'Step forward and lower until both legs are near 90 degrees.', 'BUILT_IN', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
