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

export type TrainingSessionResponse = {
  id: string;
  status: "planned" | "in_progress" | "completed" | "cancelled";
  startedAt: string | null;
  finishedAt: string | null;
  training: { name: string; description: string | null };
  exercises: {
    id: string;
    exerciseName: string;
    position: number;
    exercise: {
      description: string;
      muscleGroup: string;
      equipment: string | null;
    };
    sets: SessionSet[];
  }[];
};
