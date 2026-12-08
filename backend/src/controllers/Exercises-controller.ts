import { Response, Request } from "express";
import { AppError } from "../utils/AppError.js";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

class ExercisesController {
  async index(request: Request, response: Response) {
    const paramsSchema = z.object({
      trainingId: z.uuid(),
    });

    const { trainingId } = paramsSchema.parse(request.params);

    const userId = request.user?.id;
    if (!userId) throw new AppError("Usuário não autenticado.", 401);
    const training = await prisma.training.findFirst({
      where: { id: trainingId, userId },
    });
    if (!training) throw new AppError("Treino não encontrado.", 404);

    const exercisesTraining = await prisma.trainingExercise.findMany({
      where: { trainingId },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      include: { exercise: true },
    });

    const exercises = exercisesTraining.map((exercise) => ({
      id: exercise.id,
      set: exercise.sets,
      repetitions: exercise.repetitions,
      weight: exercise.weight,
      interval: exercise.interval,
      name: exercise.exercise.name,
      muscleGroup: exercise.exercise.muscleGroup,
    }));

    return response.json(exercises);
  }

  async indexExercises(request: Request, response: Response) {
    const exercises = await prisma.exercise.findMany({});

    return response.json(exercises);
  }
}

export { ExercisesController };
