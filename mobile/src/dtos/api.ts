export type User = { id: string; name: string; email: string };
export type AuthSession = { token: string; user: User };
export type Tag = "push" | "pull" | "legs" | "full" | "core" | "hit";
export type Difficulty = "beginner" | "intermediary" | "advanced";
export type Exercise = {
  id: string;
  name: string;
  description: string;
  muscleGroup: string;
  equipment: string | null;
};
export type Training = {
  id: string;
  name: string;
  description: string | null;
  tag: Tag;
  difficulty: Difficulty;
  exercises: {
    id: string;
    name: string;
    muscleGroup: string;
    set: number | null;
    repetitions: string | null;
    weight: string | null;
    interval: string | null;
  }[];
};
export type TargetMuscle = { id: string; name: string | null };
export type SessionSet = {
  id: string;
  number: number;
  status: "pending" | "completed" | "skipped";
  plannedRepetitions: string | null;
  plannedWeight: string | null;
  plannedRest: string | null;
  actualRepetitions: number | null;
  actualWeightKg: string | null;
};
export type TrainingSession = {
  id: string;
  status: "planned" | "in_progress" | "completed" | "cancelled";
  startedAt: string | null;
  finishedAt: string | null;
  training: { name: string; description: string | null };
  exercises: {
    id: string;
    exerciseName: string;
    position: number;
    exercise: Pick<Exercise, "description" | "muscleGroup" | "equipment">;
    sets: SessionSet[];
  }[];
};
