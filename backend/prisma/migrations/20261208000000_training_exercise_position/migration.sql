ALTER TABLE "TrainingExercise" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "trainingId" ORDER BY "createdAt", id) AS position
  FROM "TrainingExercise"
)
UPDATE "TrainingExercise" AS item SET position = ordered.position FROM ordered WHERE item.id = ordered.id;
